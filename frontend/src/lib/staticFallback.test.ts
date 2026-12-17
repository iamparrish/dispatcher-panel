import { describe, it, expect, vi, beforeEach } from 'vitest';
import { tryStaticFallback } from './staticFallback';

describe('staticFallback search safety contract', () => {
  beforeEach(() => {
    const mockHospitals = {
      items: [
        {
          id: 'h1',
          name: 'AIIMS Raipur',
          city: 'Raipur',
          district: 'Raipur',
          address: 'Tatibandh, Raipur',
          lat: 21.257,
          lng: 81.579,
          isSample: false,
          traumaLevel: 'LEVEL_1',
          type: 'MEDICAL_COLLEGE',
          verificationStatus: 'VERIFIED',
          sourceTrust: { isAuthorised: true, tier: 'GOV_STATUTORY', domain: 'aiimsraipur.edu.in' },
        },
      ],
    };
    const empty = { items: [] };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const payload = String(url).includes('hospitals.json') ? mockHospitals : empty;
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
  });

  it('Returns complete SmartSearchResponse arrays (medicines, urgentFirstAidGuides, hospitals) without undefined fields', async () => {
    const res = await tryStaticFallback<any>('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query: 'Raipur', preferredLanguage: 'en' }),
    });
    expect(res).not.toBeNull();
    expect(Array.isArray(res.hospitals)).toBe(true);
    expect(Array.isArray(res.osmHospitals)).toBe(true);
    expect(Array.isArray(res.medicines)).toBe(true);
    expect(Array.isArray(res.urgentFirstAidGuides)).toBe(true);
    expect(Array.isArray(res.suggestions)).toBe(true);
    expect(res.hospitals[0].name).toBe('AIIMS Raipur');
  });
});
