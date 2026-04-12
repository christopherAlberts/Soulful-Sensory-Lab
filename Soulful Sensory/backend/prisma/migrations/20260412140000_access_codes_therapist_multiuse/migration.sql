-- AlterTable
ALTER TABLE "AccessCode" ADD COLUMN IF NOT EXISTS "therapist_profile_id" TEXT;
ALTER TABLE "AccessCode" ADD COLUMN IF NOT EXISTS "assigned_at" TIMESTAMP(3);

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AccessCode_therapist_profile_id_fkey'
  ) THEN
    ALTER TABLE "AccessCode" ADD CONSTRAINT "AccessCode_therapist_profile_id_fkey"
      FOREIGN KEY ("therapist_profile_id") REFERENCES "TherapistProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Allow multiple questionnaire rounds per access code
ALTER TABLE "QuestionnaireResponse" DROP CONSTRAINT IF EXISTS "QuestionnaireResponse_access_code_id_key";

-- Allow multiple reports referencing the same code (one per completion)
ALTER TABLE "Report" DROP CONSTRAINT IF EXISTS "Report_access_code_id_key";

CREATE INDEX IF NOT EXISTS "QuestionnaireResponse_access_code_id_idx" ON "QuestionnaireResponse"("access_code_id");
