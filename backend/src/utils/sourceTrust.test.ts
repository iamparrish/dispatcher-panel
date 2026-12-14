import { describe, it, expect } from 'vitest';
import { classifySourceTrust } from './sourceTrust.js';

describe('Trusted & Authorised Source Verification', () => {
  it('marks .gov.in, .nic.in, and AIIMS portals as GOV_STATUTORY authorised sources', () => {
    const aiims = classifySourceTrust({ sourceUrl: 'https://www.aiimsraipur.edu.in', isSample: false });
    expect(aiims.tier).toBe('GOV_STATUTORY');
    expect(aiims.isAuthorised).toBe(true);
    expect(aiims.domain).toBe('aiimsraipur.edu.in');

    const erss = classifySourceTrust({ sourceUrl: 'https://112.gov.in/', isSample: false });
    expect(erss.tier).toBe('GOV_STATUTORY');
    expect(erss.isAuthorised).toBe(true);
  });

  it('marks official private/trust hospital portals as OFFICIAL_INSTITUTION authorised sources', () => {
    const apollo = classifySourceTrust({ sourceUrl: 'https://www.apollohospitals.com', isSample: false });
    expect(apollo.tier).toBe('OFFICIAL_INSTITUTION');
    expect(apollo.isAuthorised).toBe(true);
  });

  it('flags unknown third-party aggregators and sample records as NOT authorised', () => {
    const aggregator = classifySourceTrust({ sourceUrl: 'https://www.random-directory.example/hospital', isSample: false });
    expect(aggregator.isAuthorised).toBe(false);
    expect(aggregator.tier).toBe('UNVERIFIED_OR_SAMPLE');

    const sample = classifySourceTrust({ sourceUrl: 'https://www.aiimsraipur.edu.in', isSample: true });
    expect(sample.isAuthorised).toBe(false);
  });
});
