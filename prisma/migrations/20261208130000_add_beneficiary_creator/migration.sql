ALTER TABLE "Beneficiary" ADD COLUMN "createdById" TEXT;

CREATE INDEX "Beneficiary_createdById_registrationDate_idx" ON "Beneficiary"("createdById", "registrationDate");

ALTER TABLE "Beneficiary" ADD CONSTRAINT "Beneficiary_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
