-- Add new scoring types, migrate AVOIDANCE -> SENSITIVE, replace enum (remove AVOIDANCE).
-- Enum ADD VALUE must be visible before UPDATE; run outside a single transaction.
-- prisma:disable-transaction

ALTER TYPE "ScoringType" ADD VALUE 'NEUTRAL';
ALTER TYPE "ScoringType" ADD VALUE 'SENSITIVE';

UPDATE "Question" SET scoring_type = 'SENSITIVE' WHERE scoring_type = 'AVOIDANCE';

ALTER TYPE "ScoringType" RENAME TO "ScoringType_old";
CREATE TYPE "ScoringType" AS ENUM ('SEEKING', 'NEUTRAL', 'SENSITIVE');
ALTER TABLE "Question" ALTER COLUMN "scoring_type" TYPE "ScoringType" USING ("scoring_type"::text::"ScoringType");
DROP TYPE "ScoringType_old";
