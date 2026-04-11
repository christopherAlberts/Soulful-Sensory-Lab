-- CreateEnum
CREATE TYPE "AdminTodoCategory" AS ENUM ('GENERAL', 'IT_DEVELOPMENT', 'OPERATIONS', 'CLINICAL');

-- AlterTable
ALTER TABLE "admin_todos" ADD COLUMN "category" "AdminTodoCategory" NOT NULL DEFAULT 'GENERAL';
