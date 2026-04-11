-- CreateEnum
CREATE TYPE "PatientLifeStage" AS ENUM ('PROFESSIONAL', 'IN_SCHOOL', 'STUDYING', 'OTHER');

-- AlterTable
ALTER TABLE "patient_profiles" ADD COLUMN "date_of_birth" DATE;
ALTER TABLE "patient_profiles" ADD COLUMN "phone" TEXT;
ALTER TABLE "patient_profiles" ADD COLUMN "life_stage" "PatientLifeStage";
