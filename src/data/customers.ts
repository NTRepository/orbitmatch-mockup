import { Customer } from '../types';

// Four fictional customers, each with a distinct trade-document policy.
// Rule `description` fields are written as instructions the validation model
// evaluates against the actual uploaded documents.

export const customers: Customer[] = [
  {
    id: 'aurora-retail',
    name: 'Aurora Retail Group',
    industry: 'Apparel & general merchandise',
    region: 'United States (importer)',
    blurb: 'US apparel importer. Standard four-document trade pack, USD-only, limited sourcing countries.',
    requiredDocuments: ['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Certificate of Origin'],
    rules: [
      {
        id: 'aurora-required-docs',
        title: 'All required documents present',
        description:
          'The batch must include a Commercial Invoice, a Packing List, a Bill of Lading, and a Certificate of Origin. Fail if any of these document types is missing.',
        severity: 'error',
      },
      {
        id: 'aurora-currency-usd',
        title: 'Invoice currency is USD',
        description: 'The Commercial Invoice total and unit prices must be denominated in US Dollars (USD). Fail if any other currency is used.',
        severity: 'error',
      },
      {
        id: 'aurora-origin-approved',
        title: 'Country of origin is approved',
        description:
          "The Certificate of Origin's country of origin must be one of: Vietnam, India, Bangladesh, or Indonesia. Fail if the origin is any other country.",
        severity: 'error',
      },
      {
        id: 'aurora-weight-match',
        title: 'Net weight matches across Packing List and Bill of Lading',
        description:
          'The total net weight stated on the Packing List must match the net weight on the Bill of Lading (allow rounding within 1%). Fail if they differ materially.',
        severity: 'error',
      },
      {
        id: 'aurora-hs-codes',
        title: 'HS tariff codes present on Invoice',
        description: 'Each line item on the Commercial Invoice should list an HS (tariff) code. Warn if HS codes are missing.',
        severity: 'warning',
      },
      {
        id: 'aurora-incoterm-fob',
        title: 'Incoterms are FOB',
        description: 'The agreed Incoterm should be FOB. Warn if a different Incoterm (e.g. CIF, EXW) is used.',
        severity: 'warning',
      },
    ],
  },
  {
    id: 'pacific-foods',
    name: 'Pacific Foods Trading',
    industry: 'Food & perishables import',
    region: 'Australia (importer)',
    blurb: 'Perishable-food importer with strict compliance: phytosanitary and health certificates are mandatory.',
    requiredDocuments: [
      'Commercial Invoice',
      'Packing List',
      'Bill of Lading',
      'Certificate of Origin',
      'Phytosanitary Certificate',
      'Health Certificate',
    ],
    rules: [
      {
        id: 'pacific-required-docs',
        title: 'Core trade documents present',
        description:
          'The batch must include a Commercial Invoice, a Packing List, a Bill of Lading, and a Certificate of Origin. Fail if any is missing.',
        severity: 'error',
      },
      {
        id: 'pacific-phyto',
        title: 'Phytosanitary Certificate present',
        description:
          'A valid Phytosanitary Certificate must be included for plant-based or perishable goods. Fail if it is missing.',
        severity: 'error',
      },
      {
        id: 'pacific-health',
        title: 'Health Certificate present',
        description: 'A Health Certificate issued by a competent authority must be included. Fail if it is missing.',
        severity: 'error',
      },
      {
        id: 'pacific-origin-stated',
        title: 'Country of origin clearly stated',
        description: 'The Certificate of Origin must clearly state a country of origin. Fail if the origin is blank or illegible.',
        severity: 'error',
      },
      {
        id: 'pacific-value-match',
        title: 'Invoice value reconciles with Packing List',
        description:
          'The total value on the Commercial Invoice should reconcile with the goods described on the Packing List (same quantities / line items). Warn on discrepancies.',
        severity: 'warning',
      },
      {
        id: 'pacific-shipment-fresh',
        title: 'Shipment date is recent',
        description:
          'For perishables, the shipment/loading date on the Bill of Lading should be within the last 30 days relative to the documents. Warn if the shipment looks stale.',
        severity: 'warning',
      },
    ],
  },
  {
    id: 'nordwind-logistics',
    name: 'Nordwind Logistics GmbH',
    industry: 'Industrial machinery',
    region: 'Germany (EU importer)',
    blurb: 'EU machinery importer. EUR-denominated, CIF terms, insurance certificate required.',
    requiredDocuments: ['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Certificate of Origin', 'Insurance Certificate'],
    rules: [
      {
        id: 'nordwind-required-docs',
        title: 'All required documents present',
        description:
          'The batch must include a Commercial Invoice, Packing List, Bill of Lading, Certificate of Origin, and an Insurance Certificate. Fail if any is missing.',
        severity: 'error',
      },
      {
        id: 'nordwind-currency-eur',
        title: 'Invoice currency is EUR',
        description: 'The Commercial Invoice must be denominated in Euros (EUR). Fail if any other currency is used.',
        severity: 'error',
      },
      {
        id: 'nordwind-incoterm-cif',
        title: 'Incoterms are CIF',
        description: 'The agreed Incoterm must be CIF (cost, insurance, freight). Fail if a non-CIF Incoterm is stated.',
        severity: 'error',
      },
      {
        id: 'nordwind-insurance-cover',
        title: 'Insurance covers at least 110% of invoice value',
        description:
          'The Insurance Certificate sum insured should be at least 110% of the Commercial Invoice total. Warn if coverage is below 110%.',
        severity: 'warning',
      },
      {
        id: 'nordwind-origin-stated',
        title: 'Country of origin stated',
        description: 'The Certificate of Origin must state a country of origin. Warn if unclear.',
        severity: 'warning',
      },
    ],
  },
  {
    id: 'meridian-electronics',
    name: 'Meridian Electronics',
    industry: 'Consumer electronics',
    region: 'United Arab Emirates (importer)',
    blurb: 'High-value electronics importer trading under a Letter of Credit. Invoice must stay within the LC amount.',
    requiredDocuments: ['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Certificate of Origin', 'Letter of Credit'],
    rules: [
      {
        id: 'meridian-required-docs',
        title: 'All required documents present',
        description:
          'The batch must include a Commercial Invoice, Packing List, Bill of Lading, Certificate of Origin, and a Letter of Credit. Fail if any is missing.',
        severity: 'error',
      },
      {
        id: 'meridian-lc-amount',
        title: 'Invoice total within Letter of Credit amount',
        description:
          'The Commercial Invoice total must be less than or equal to the amount authorised on the Letter of Credit. Fail if the invoice exceeds the LC amount.',
        severity: 'error',
      },
      {
        id: 'meridian-currency-usd',
        title: 'Invoice currency is USD',
        description: 'The Commercial Invoice must be denominated in US Dollars (USD). Fail if any other currency is used.',
        severity: 'error',
      },
      {
        id: 'meridian-lc-beneficiary',
        title: 'LC beneficiary matches shipper/exporter',
        description:
          'The beneficiary named on the Letter of Credit should match the shipper/exporter named on the Commercial Invoice and Bill of Lading. Warn on a mismatch.',
        severity: 'warning',
      },
      {
        id: 'meridian-serials',
        title: 'Model / serial references on Packing List',
        description: 'The Packing List should list model numbers or serial references for the electronics. Warn if absent.',
        severity: 'warning',
      },
    ],
  },
];

export function getCustomer(id: string): Customer | undefined {
  return customers.find((c) => c.id === id);
}
