-- CreateEnum
CREATE TYPE "AdminTodoStatus" AS ENUM ('ASSIGNED', 'PENDING', 'REJECTED', 'COMPLETED', 'RESOLVED');

-- CreateTable
CREATE TABLE "admin_todos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "AdminTodoStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assigner_id" TEXT NOT NULL,
    "assignee_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_todos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_todos_status_idx" ON "admin_todos"("status");

-- AddForeignKey
ALTER TABLE "admin_todos" ADD CONSTRAINT "admin_todos_assigner_id_fkey" FOREIGN KEY ("assigner_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "admin_todos" ADD CONSTRAINT "admin_todos_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
