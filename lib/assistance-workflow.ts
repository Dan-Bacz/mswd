import type { AssistanceType } from "@/lib/assistance";

export const ASSISTANCE_CASE_STEPS = ["Assistance form", "Supporting documents", "Valid ID", "Release and receipt"] as const;
export const MAX_ASSISTANCE_DOCUMENT_BYTES = 3 * 1024 * 1024;

type Requirement = { key: string; label: string; detail: string; required?: boolean };

const requirements: Record<AssistanceType, Requirement[]> = {
  BURIAL_FUNERAL_ASSISTANCE: [
    { key: "death-certificate", label: "Death certificate", detail: "Upload the registered death certificate or a certified copy.", required: true },
    { key: "funeral-contract", label: "Funeral contract", detail: "Include the funeral contract for funeral-bill cases, or the transfer permit for transfer of remains." },
    { key: "funeral-balance", label: "Funeral bill or outstanding balance", detail: "Include a statement of account, certificate of balance, or promissory note when applicable." },
  ],
  MEDICAL_ASSISTANCE: [
    { key: "hospital-bill", label: "Hospital bill", detail: "Upload the hospital bill or an official statement of account showing the balance.", required: true },
    { key: "clinical-document", label: "Clinical document", detail: "Include the medical certificate, clinical abstract, or discharge summary when applicable." },
    { key: "prescription", label: "Prescription or laboratory request", detail: "Attach if it supports the request." },
  ],
  EDUCATIONAL_ASSISTANCE: [
    { key: "school-record", label: "Proof of enrollment or school record", detail: "Upload a certificate of enrollment, Certificate of Registration (COR), or Transcript of Records (TOR).", required: true },
    { key: "school-id", label: "School ID", detail: "Include a validated school ID when applicable." },
  ],
  FINANCIAL_ASSISTANCE: [
    { key: "financial-need", label: "Evidence of financial need", detail: "Examples include a barangay certificate of indigency or need and a bill, incident report, or other evidence relevant to the request." },
  ],
  FOOD_ASSISTANCE: [
    { key: "food-need", label: "Evidence of food assistance need", detail: "When applicable, include a barangay certificate of residency or indigency, an endorsement, or proof of hospital admission." },
  ],
  PSYCHOSOCIAL_SUPPORT: [
    { key: "psychosocial-referral", label: "Referral or social worker assessment", detail: "Attach if needed for this case. Include only information necessary for the referral or service." },
  ],
  TRANSPORTATION_ASSISTANCE: [
    { key: "travel-support", label: "Evidence of the reason for travel", detail: "Examples include a medical certificate, death certificate, police report, or court document, depending on the case." },
    { key: "travel-cost", label: "Travel itinerary or fare estimate", detail: "Attach when available to support the requested cost." },
  ],
  REFERRAL_LINKAGE: [
    { key: "referral", label: "Referral or endorsement", detail: "Attach an applicable referral letter or receiving agency endorsement." },
  ],
  OTHER: [
    { key: "service-evidence", label: "Evidence supporting the request", detail: "Attach the document identified during the social worker’s assessment, such as a certification or referral." },
  ],
};

export const validIdRequirement: Requirement = {
  key: "valid-id", label: "Valid ID", detail: "Upload or capture a clear copy of the beneficiary’s or authorized representative’s valid ID.", required: true,
};

export function assistanceDocuments(type: AssistanceType) {
  return [
    ...requirements[type],
    { key: "supporting", label: "Additional supporting document", detail: "For example, an authorization letter, case summary, or other requirement identified by your office." },
  ];
}
