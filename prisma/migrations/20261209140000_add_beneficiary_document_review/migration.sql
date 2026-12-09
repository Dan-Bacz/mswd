CREATE TYPE "BeneficiaryDocumentReviewStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
ALTER TABLE "Document" ADD COLUMN "reviewStatus" "BeneficiaryDocumentReviewStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Document" ADD COLUMN "reviewNote" TEXT;
