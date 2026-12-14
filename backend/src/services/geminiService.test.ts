import { describe, it, expect } from 'vitest';
import {
  deterministicMultilingualParser,
  detectUrgentSignals,
  verifySummaryContainsNoInventedPhones,
} from './geminiService.js';

describe('Stage 3 Gemini Parser, Fallback & Safety Guards', () => {
  it('parses Hinglish trauma + ICU query accurately', () => {
    const res = deterministicMultilingualParser('Bhilai me ICU wala trauma hospital kahan hai?');
    expect(res.intent).toBe('hospital');
    expect(res.city).toBe('Bhilai');
    expect(res.needs).toContain('icu');
    expect(res.needs).toContain('trauma');
    expect(res.language).toBe('hi');
  });

  it('parses Hindi Devanagari bleeding query as urgent first_aid', () => {
    const res = deterministicMultilingualParser('सड़क दुर्घटना में बहुत खून बह रहा है क्या करें');
    expect(res.intent).toBe('first_aid');
    expect(res.language).toBe('hi');
    expect(res.urgent).toBe(true);
  });

  it('detects urgent keywords and returns matching first-aid guide + dosing refusal', () => {
    const sig = detectUrgentSignals('heavy bleeding after accident, how many mg ibuprofen?');
    expect(sig.isUrgent).toBe(true);
    expect(sig.matchedGuides[0].id).toBe('bleeding');
    expect(sig.asksDosingOrDiagnosis).toBe(true);
  });

  it('blocks hallucinated phone numbers not present in verified DATA', () => {
    const data = [{ name: 'SAMPLE Hospital', phone: '+91-0000-100001' }];
    expect(
      verifySummaryContainsNoInventedPhones('Call 112 or +91-0000-100001 for SAMPLE Hospital.', data)
    ).toBe(true);
    expect(
      verifySummaryContainsNoInventedPhones('Call fake number 9876543210 immediately.', data)
    ).toBe(false);
  });
});
