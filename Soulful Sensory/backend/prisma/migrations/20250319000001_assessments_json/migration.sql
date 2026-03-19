-- Add assessments_json columns
ALTER TABLE "AccessCode" ADD COLUMN IF NOT EXISTS "assessments_json" TEXT;
ALTER TABLE "QuestionnaireResponse" ADD COLUMN IF NOT EXISTS "assessments_json" TEXT;
ALTER TABLE "CodeRequest" ADD COLUMN IF NOT EXISTS "assessments_json" TEXT;

-- Set default for existing rows
UPDATE "AccessCode" SET assessments_json = '["sensory","sentiment"]' WHERE assessments_json IS NULL;
UPDATE "QuestionnaireResponse" SET assessments_json = '["sensory","sentiment"]' WHERE assessments_json IS NULL;
UPDATE "CodeRequest" SET assessments_json = '["sensory","sentiment"]' WHERE assessments_json IS NULL;

-- Drop old columns if they exist
ALTER TABLE "AccessCode" DROP COLUMN IF EXISTS "include_sentiment";
ALTER TABLE "QuestionnaireResponse" DROP COLUMN IF EXISTS "include_sentiment_section";
ALTER TABLE "CodeRequest" DROP COLUMN IF EXISTS "include_sentiment";
