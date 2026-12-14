import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

const app = createApp();

describe('Stages 4 & 5 API integration (Dispatcher & Provider)', () => {
  const createdCaseIds: string[] = [];
  let dispatcherCookie = '';
  let hospitalCookie = '';
  let ambulanceCookie = '';

  beforeAll(async () => {
    const [dRes, hRes, aRes] = await Promise.all([
      request(app)
        .post('/api/auth/login')
        .send({ email: 'dispatcher@dispatcher-demo.invalid', password: 'DispatchDemo@2026' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'hospital@dispatcher-demo.invalid', password: 'HospitalDemo@2026' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'ambulance@dispatcher-demo.invalid', password: 'AmbulanceDemo@2026' }),
    ]);

    dispatcherCookie = (dRes.headers['set-cookie']?.[0] || '').split(';')[0];
    hospitalCookie = (hRes.headers['set-cookie']?.[0] || '').split(';')[0];
    ambulanceCookie = (aRes.headers['set-cookie']?.[0] || '').split(';')[0];
  });

  afterAll(async () => {
    if (createdCaseIds.length > 0) {
      await prisma.case.deleteMany({ where: { id: { in: createdCaseIds } } });
    }
    await prisma.$disconnect();
  });

  it('Enforces role authorization on dispatcher and provider routes', async () => {
    const anonDispatch = await request(app).get('/api/dispatch/cases');
    expect(anonDispatch.status).toBe(401);

    const hospitalTryingDispatch = await request(app)
      .get('/api/dispatch/cases')
      .set('Cookie', hospitalCookie);
    expect(hospitalTryingDispatch.status).toBe(403);

    const removedAdmin = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', dispatcherCookie);
    expect(removedAdmin.status).toBe(404);
  });

  it('Supports Stage 4 case lifecycle, ranking, call attempt/confirm, PII-scrubbed Gemini draft, and 409 conflict lock', async () => {
    const createRes = await request(app)
      .post('/api/dispatch/cases')
      .set('Cookie', dispatcherCookie)
      .send({
        locationText: 'NH-53 Tatibandh Flyover, Raipur',
        city: 'Raipur',
        lat: 21.261,
        lng: 81.576,
        severity: 'CRITICAL',
        victimCount: 2,
        visibleCondition: 'Caller: Rajesh (+91-9876543210) reports leg fracture and bleeding',
        callerNote: 'Email rajesh@example.com — urgent highway crash',
      });
    expect(createRes.status).toBe(201);
    const createdCase = createRes.body.caseRecord;
    createdCaseIds.push(createdCase.id);
    expect(createdCase.version).toBe(1);

    // Fetch ranked ambulances & hospitals
    const detailRes = await request(app)
      .get(`/api/dispatch/cases/${createdCase.id}`)
      .set('Cookie', dispatcherCookie);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.recommendedAmbulances.length).toBeGreaterThan(0);
    expect(detailRes.body.recommendedHospitals.length).toBeGreaterThan(0);

    const topAmbId = detailRes.body.recommendedAmbulances[0].id;
    const topHosId = detailRes.body.recommendedHospitals[0].id;

    // Call attempt + separate confirmation
    const attemptRes = await request(app)
      .post(`/api/dispatch/cases/${createdCase.id}/calls`)
      .set('Cookie', dispatcherCookie)
      .send({
        mode: 'ATTEMPT',
        targetType: 'AMBULANCE',
        targetId: topAmbId,
        targetName: detailRes.body.recommendedAmbulances[0].name,
      });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.action.actionType).toBe('CALL_ATTEMPT');

    const confirmRes = await request(app)
      .post(`/api/dispatch/cases/${createdCase.id}/calls`)
      .set('Cookie', dispatcherCookie)
      .send({
        mode: 'CONFIRM',
        targetType: 'AMBULANCE',
        targetId: topAmbId,
        targetName: detailRes.body.recommendedAmbulances[0].name,
        answered: true,
      });
    expect(confirmRes.status).toBe(201);
    expect(confirmRes.body.action.answered).toBe(true);

    // Update status + assign ambulance & hospital with version 1 -> advances to version 2
    const patchRes = await request(app)
      .patch(`/api/dispatch/cases/${createdCase.id}`)
      .set('Cookie', dispatcherCookie)
      .send({
        version: 1,
        status: 'AMBULANCE_CONTACTED',
        assignedAmbulanceId: topAmbId,
        assignedHospitalId: topHosId,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.caseRecord.version).toBe(2);

    // Stale version 1 edit MUST fail with 409 Conflict instead of overwriting
    const conflictRes = await request(app)
      .patch(`/api/dispatch/cases/${createdCase.id}`)
      .set('Cookie', dispatcherCookie)
      .send({
        version: 1,
        status: 'CLOSED',
      });
    expect(conflictRes.status).toBe(409);

    // Draft handover summary scrubs personal phone/email/names
    const aiRes = await request(app)
      .post(`/api/dispatch/cases/${createdCase.id}/ai-summary`)
      .set('Cookie', dispatcherCookie)
      .send({ language: 'en' });
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.draftSummary).not.toContain('9876543210');
    expect(aiRes.body.draftSummary).not.toContain('rajesh@example.com');
  });

  it('Scopes hospital & ambulance providers to own entity and queues verification on phone/email edit', async () => {
    const hosGet = await request(app)
      .get('/api/provider/hospital')
      .set('Cookie', hospitalCookie);
    expect(hosGet.status).toBe(200);
    const origPhone = hosGet.body.hospital.phoneMain;
    const origStatus = hosGet.body.hospital.verificationStatus;

    // Even if another query hospitalId is passed, hospital user gets own record only
    const patchPhone = await request(app)
      .patch('/api/provider/hospital?hospitalId=someone-else')
      .set('Cookie', hospitalCookie)
      .send({ phoneMain: '0771-9998887', icuFree: 4 });
    expect(patchPhone.status).toBe(200);
    expect(patchPhone.body.reverificationQueued).toBe(true);
    expect(patchPhone.body.hospital.verificationStatus).toBe('NEEDS_RECHECK');

    // Restore original phone & verification status
    await prisma.hospital.update({
      where: { id: hosGet.body.hospital.id },
      data: { phoneMain: origPhone, verificationStatus: origStatus },
    });

    // Ambulance provider availability toggle
    const ambGet = await request(app)
      .get('/api/provider/ambulance')
      .set('Cookie', ambulanceCookie);
    expect(ambGet.status).toBe(200);

    const ambPatch = await request(app)
      .patch('/api/provider/ambulance')
      .set('Cookie', ambulanceCookie)
      .send({ availability: 'BUSY', availabilityNote: 'Test busy status' });
    expect(ambPatch.status).toBe(200);
    expect(ambPatch.body.ambulance.availability).toBe('BUSY');

    await prisma.ambulanceService.update({
      where: { id: ambGet.body.ambulance.id },
      data: { availability: 'AVAILABLE', availabilityNote: null },
    });
  });
});
