export type SourceTrustTier =
  | 'GOV_STATUTORY'
  | 'OFFICIAL_INSTITUTION'
  | 'COMMUNITY_MAP'
  | 'UNVERIFIED_OR_SAMPLE';

export interface SourceTrustInfo {
  tier: SourceTrustTier;
  isAuthorised: boolean;
  label: string;
  domain: string | null;
  explanation: string;
}

const GOV_STATUTORY_DOMAINS = [
  '112.gov.in',
  'nhai.gov.in',
  'nhm.gov.in',
  'mohfw.gov.in',
  'morth.nic.in',
  'ndma.gov.in',
  'wcd.gov.in',
  'tourism.gov.in',
  'indianrailways.gov.in',
  'railmadad.indianrailways.gov.in',
  'cybercrime.gov.in',
  'telemanas.mohfw.gov.in',
  'socialjustice.gov.in',
  'powermin.gov.in',
  'ipc.gov.in',
  'who.int',
  'indianredcross.org',
  'durg.gov.in',
  'raipur.gov.in',
  'education.rajasthan.gov.in',
  'bengaluruurban.nic.in',
  'gmchassam.gov.in',
  'tmc.kerala.gov.in',
  'neigrihms.gov.in',
  'vmmc-sjh.mohfw.gov.in',
  'mmc.tn.gov.in',
  'ipgmer.gov.in',
  'aiimsraipur.edu.in',
  'aiimsbhopal.edu.in',
  'aiimsnagpur.edu.in',
  'aiimsbhubaneswar.nic.in',
  'aiimspatna.edu.in',
  'aiimsjodhpur.edu.in',
  'aiimsrishikesh.edu.in',
  'aiimsmangalagiri.edu.in',
  'aiimskalyani.edu.in',
  'aiimsgorakhpur.edu.in',
  'aiimsbathinda.edu.in',
  'aiimsdeoghar.edu.in',
  'aiimsbilaspur.edu.in',
  'aiimsrajkot.edu.in',
  'aiimsbibinagar.edu.in',
  'aiimsguwahati.ac.in',
  'aiimsjammu.edu.in',
  'jpnatc.org',
  'jipmer.edu.in',
  'pgimer.edu.in',
  'nimhans.ac.in',
  'kgmu.org',
  'nims.edu.in',
  'sgpgims.in',
  'sgpgims.org.in',
  'rimsranchi.ac.in',
  'rims.edu.in',
  'scbmch.in',
  'cimsbilaspur.ac.in',
  'gmcjagdalpur.ac.in',
  'gmcraigarh.edu.in',
  'igmcshimla.edu.in',
  'ltmgh.com',
  'kem.edu',
  'ptjnmcraipur.in',
  'drbramhraipur.in',
  'osmaniamedicalcollege.edu.in',
  'bjgmc.edu.in',
  'mgmmcindore.in',
  'civilhospitalamdavad.org',
  'abvmgmcrajnandgaon.ac.in',
  'cgmec.in',
  'cgstate.gov.in',
  'gmcmahasamund.ac.in',
  'gmckanker.in',
  'dhamtari.gov.in',
  'aiimsmadurai.edu.in',
  'bhu.ac.in',
  'nchsurat.org',
  'vadodara.gujarat.gov.in',
  'gmcaurangabad.com',
  'mgmmedicalcollege.org',
  'gsvmmedicalcollege.com',
  'snmcagra.ac.in',
  'mlnmc.edu.in',
  'gmc.edu.in',
  'gmcgoa.edu.in',
  'medicaleducation.rajasthan.gov.in',
  'assammedicalcollege.in',
  'vimsar.ac.in',
  'mkcgmch.org',
  'gmcpatiala.edu.in',
  'gdmcuk.com',
  'agmc.ac.in',
  'sikkimhealth.gov.in',
  'patnamedicalcollege.edu.in',
  'igims.org',
  'rmlh.nic.in',
  'lnjp.delhi.gov.in',
  'gmcjjh.edu.in',
  'uhsr.ac.in',
  'aiimsrbl.edu.in',
  'maduraimedicalcollege.ac.in',
  'gmch.gov.in',
  'stanleymedicalcollege.in',
  'stanleymedicalcollege.ac.in',
  'skims.ac.in',
  'svimstpt.ap.nic.in',
];

const OFFICIAL_INSTITUTION_DOMAINS = [
  'cmcvellore.ac.in',
  'apollohospitals.com',
  'narayanahealth.org',
  'medanta.org',
  'manipalhospitals.com',
  'kokilabenhospital.com',
  'rubyhall.com',
  'maxhealthcare.in',
  'fortishealthcare.com',
  'ramkrishnacarehospitals.com',
  'shribalajihospital.com',
  'sail.co.in',
  'gmcnagpur.org',
  'kghvisakhapatnam.com',
  'gmcambikapur.co.in',
  'kimshospitals.com',
  'amritahospitals.org',
  'asterhospitals.in',
  'kmchhospitals.com',
  'sgrh.com',
  'stjohns.in',
  'jsshospital.in',
  'lilavatihospital.com',
  'dmhospital.org',
  'khmanipal.com',
  'dmch.edu',
  'psghospitals.com',
  'tatamainhospital.com',
  'cmcludhiana.in',
  'kims.kiit.ac.in',
];

export function extractHostname(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    return u.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return null;
  }
}

function matchesDomainList(hostname: string, allowList: string[]): boolean {
  return allowList.some((allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`));
}

/**
 * Checks whether a record's sourceUrl originates from a trusted government, statutory,
 * AIIMS/INI, or official hospital institutional portal.
 */
export function classifySourceTrust(params: {
  sourceUrl?: string | null;
  isSample?: boolean;
}): SourceTrustInfo {
  if (params.isSample) {
    return {
      tier: 'UNVERIFIED_OR_SAMPLE',
      isAuthorised: false,
      label: 'Prototype Sample Record',
      domain: 'sample.invalid',
      explanation: 'Seeded prototype placeholder record; not an authorised real-world listing.',
    };
  }

  const host = extractHostname(params.sourceUrl);
  if (!host || host === 'sample.invalid') {
    return {
      tier: 'UNVERIFIED_OR_SAMPLE',
      isAuthorised: false,
      label: 'Unverified / No Official Source URL',
      domain: host,
      explanation: 'No verified official or government source URL recorded yet.',
    };
  }

  if (host === 'openstreetmap.org' || host.endsWith('.openstreetmap.org')) {
    return {
      tier: 'COMMUNITY_MAP',
      isAuthorised: false,
      label: 'OpenStreetMap Public Listing (Confirm Directly)',
      domain: host,
      explanation: 'Community map data from OpenStreetMap; verify details directly before relying on them.',
    };
  }

  if (
    host.endsWith('.gov.in') ||
    host.endsWith('.nic.in') ||
    matchesDomainList(host, GOV_STATUTORY_DOMAINS)
  ) {
    return {
      tier: 'GOV_STATUTORY',
      isAuthorised: true,
      label: 'Authorised Govt / Statutory / AIIMS Source',
      domain: host,
      explanation: `Verified against official government, statutory, or public medical authority portal (${host}).`,
    };
  }

  if (matchesDomainList(host, OFFICIAL_INSTITUTION_DOMAINS)) {
    return {
      tier: 'OFFICIAL_INSTITUTION',
      isAuthorised: true,
      label: 'Official Hospital / Accredited Portal',
      domain: host,
      explanation: `Verified against the hospital's official institutional domain (${host}).`,
    };
  }

  return {
    tier: 'UNVERIFIED_OR_SAMPLE',
    isAuthorised: false,
    label: 'Unrecognised / Third-Party Source (Needs Admin Review)',
    domain: host,
    explanation: `Domain (${host}) is not on the authorised government/official hospital allowlist.`,
  };
}
