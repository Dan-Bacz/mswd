-- Add recoverable document archiving and administrator-approved recovery requests.
CREATE TYPE "DocumentRecoveryStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "Document"
ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE INDEX "Document_beneficiaryId_deletedAt_idx"
ON "Document"("beneficiaryId", "deletedAt");

CREATE TABLE "DocumentRecoveryRequest" (
  "id" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "requestedById" TEXT NOT NULL,
  "reviewedById" TEXT,
  "reason" TEXT,
  "status" "DocumentRecoveryStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),

  CONSTRAINT "DocumentRecoveryRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DocumentRecoveryRequest_documentId_status_idx"
ON "DocumentRecoveryRequest"("documentId", "status");

CREATE INDEX "DocumentRecoveryRequest_requestedById_status_idx"
ON "DocumentRecoveryRequest"("requestedById", "status");

ALTER TABLE "DocumentRecoveryRequest"
ADD CONSTRAINT "DocumentRecoveryRequest_documentId_fkey"
FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DocumentRecoveryRequest"
ADD CONSTRAINT "DocumentRecoveryRequest_requestedById_fkey"
FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DocumentRecoveryRequest"
ADD CONSTRAINT "DocumentRecoveryRequest_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
