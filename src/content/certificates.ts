export type CertificateEntry = {
  slug: string
  title: string
  issuer: string
  category: string
  credentialType: string
  issued: string
  validity: string
  validityShort: string
  description: string
  verification: string
  verificationLabel: string
  credentialId: string | null
}

export const certificates: readonly CertificateEntry[] = [
  {
    slug: 'it-specialist-python',
    title: 'Information Technology Specialist — Python',
    issuer: 'Certiport · Pearson VUE',
    category: 'Programming',
    credentialType: 'Assessed certification',
    issued: 'July 31, 2025',
    validity: 'Five years from the issue date',
    validityShort: 'Valid 5 years',
    description:
      'Credential in Python programming, awarded after meeting the Information Technology Specialist certification requirements.',
    verification: 'https://verify.certiport.com/',
    verificationLabel: 'Certiport verification',
    credentialId: '2rNW-XMzH',
  },
  {
    slug: 'sap-autonomous-enterprise',
    title: 'SAP Certified — Positioning the Autonomous Enterprise',
    issuer: 'SAP',
    category: 'Enterprise technology',
    credentialType: 'Professional certification',
    issued: 'July 18, 2026',
    validity: 'Expires July 19, 2027',
    validityShort: 'Expires Jul 19, 2027',
    description:
      'Additional knowledge of SAP’s enterprise strategy and solution positioning. This credential complements my development work; it is not a software-development certification.',
    verification:
      'https://www.credly.com/badges/b85e3286-172d-4043-af54-31c1a2bb43ca',
    verificationLabel: 'View issuer badge',
    credentialId: null,
  },
]
