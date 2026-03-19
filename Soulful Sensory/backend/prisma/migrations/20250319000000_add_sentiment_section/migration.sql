-- AlterTable
ALTER TABLE "AccessCode" ADD COLUMN IF NOT EXISTS "include_sentiment" BOOLEAN;

-- AlterTable
ALTER TABLE "QuestionnaireResponse" ADD COLUMN IF NOT EXISTS "include_sentiment_section" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "QuestionnaireResponse" ADD COLUMN IF NOT EXISTS "sentiment_responses_json" TEXT;

-- AlterTable
ALTER TABLE "Report" ADD COLUMN IF NOT EXISTS "sentiment_scores_json" TEXT;

-- AlterTable
ALTER TABLE "CodeRequest" ADD COLUMN IF NOT EXISTS "include_sentiment" BOOLEAN;
