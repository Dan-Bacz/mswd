ALTER TABLE "BeneficiaryAssistance" ADD COLUMN "workflowStep" INTEGER;

ALTER TABLE "BeneficiaryAssistance"
ADD CONSTRAINT "BeneficiaryAssistance_workflowStep_check" CHECK (
  "workflowStep" IS NULL OR ("workflowStep" BETWEEN 1 AND 3 AND "outcome" = 'FOLLOW_UP')
  OR ("workflowStep" = 4 AND "outcome" = 'PROVIDED')
);

CREATE TABLE "AssistanceCaseDocument" (
  "id" TEXT NOT NULL,
  "assistanceId" TEXT NOT NULL,
  "documentKey" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "content" BYTEA NOT NULL,
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AssistanceCaseDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AssistanceCaseDocument_assistanceId_documentKey_key"
ON "AssistanceCaseDocument"("assistanceId", "documentKey");

ALTER TABLE "AssistanceCaseDocument"
ADD CONSTRAINT "AssistanceCaseDocument_assistanceId_fkey" FOREIGN KEY ("assistanceId")
REFERENCES "BeneficiaryAssistance"("id") ON DELETE CASCADE ON UPDATE CASCADE;
