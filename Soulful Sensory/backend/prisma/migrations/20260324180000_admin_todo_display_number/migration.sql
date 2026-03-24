-- AlterTable
ALTER TABLE "admin_todos" ADD COLUMN "display_number" SERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "admin_todos_display_number_key" ON "admin_todos"("display_number");
