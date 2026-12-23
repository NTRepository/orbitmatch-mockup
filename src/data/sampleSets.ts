import { SampleSet } from '../types';

// Pre-built document sets the user can load with one click instead of
// uploading their own. The PDFs live in public/sample-docs/<set-id>/.
// Each set is designed to pass or fail its customer's policy.

const base = `${process.env.PUBLIC_URL}/sample-docs`;

function set(
  id: string,
  customerId: string,
  label: string,
  expectedOutcome: 'approved' | 'rejected',
  note: string,
  fileNames: string[]
): SampleSet {
  return {
    id,
    label,
    customerId,
    expectedOutcome,
    note,
    files: fileNames.map((name) => ({ name, url: `${base}/${id}/${name}` })),
  };
}

export const sampleSets: SampleSet[] = [
  set(
    'aurora-pass',
    'aurora-retail',
    'Clean batch',
    'approved',
    'Complete pack, USD, Vietnam origin, matching weights.',
    ['commercial-invoice.pdf', 'packing-list.pdf', 'bill-of-lading.pdf', 'certificate-of-origin.pdf']
  ),
  set(
    'aurora-fail',
    'aurora-retail',
    'Problem batch',
    'rejected',
    'No certificate of origin, invoice in EUR, weights disagree.',
    ['commercial-invoice.pdf', 'packing-list.pdf', 'bill-of-lading.pdf']
  ),
  set(
    'pacific-pass',
    'pacific-foods',
    'Clean batch',
    'approved',
    'Full compliance pack including phytosanitary and health certificates.',
    [
      'commercial-invoice.pdf',
      'packing-list.pdf',
      'bill-of-lading.pdf',
      'certificate-of-origin.pdf',
      'phytosanitary-certificate.pdf',
      'health-certificate.pdf',
    ]
  ),
  set(
    'pacific-fail',
    'pacific-foods',
    'Problem batch',
    'rejected',
    'Missing the phytosanitary and health certificates.',
    ['commercial-invoice.pdf', 'packing-list.pdf', 'bill-of-lading.pdf', 'certificate-of-origin.pdf']
  ),
  set(
    'nordwind-pass',
    'nordwind-logistics',
    'Clean batch',
    'approved',
    'EUR, CIF, insurance covering 110% of invoice value.',
    [
      'commercial-invoice.pdf',
      'packing-list.pdf',
      'bill-of-lading.pdf',
      'certificate-of-origin.pdf',
      'insurance-certificate.pdf',
    ]
  ),
  set(
    'nordwind-fail',
    'nordwind-logistics',
    'Problem batch',
    'rejected',
    'No insurance certificate, invoice in USD, FOB instead of CIF.',
    ['commercial-invoice.pdf', 'packing-list.pdf', 'bill-of-lading.pdf', 'certificate-of-origin.pdf']
  ),
  set(
    'meridian-pass',
    'meridian-electronics',
    'Clean batch',
    'approved',
    'USD, invoice within the Letter of Credit amount, LC present.',
    [
      'commercial-invoice.pdf',
      'packing-list.pdf',
      'bill-of-lading.pdf',
      'certificate-of-origin.pdf',
      'letter-of-credit.pdf',
    ]
  ),
  set(
    'meridian-fail',
    'meridian-electronics',
    'Problem batch',
    'rejected',
    'Invoice total (USD 280k) exceeds the Letter of Credit amount (USD 250k).',
    [
      'commercial-invoice.pdf',
      'packing-list.pdf',
      'bill-of-lading.pdf',
      'certificate-of-origin.pdf',
      'letter-of-credit.pdf',
    ]
  ),
];

export function sampleSetsForCustomer(customerId: string): SampleSet[] {
  return sampleSets.filter((s) => s.customerId === customerId);
}
