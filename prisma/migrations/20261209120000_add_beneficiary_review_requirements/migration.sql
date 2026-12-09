ALTER TABLE "Beneficiary" ADD COLUMN "reviewNote" TEXT;
ALTER TABLE "Beneficiary" ADD COLUMN "missingRequirements" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
