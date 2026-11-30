ALTER TABLE "BeneficiaryAssistance"
ADD COLUMN "requiredDocumentKeys" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
