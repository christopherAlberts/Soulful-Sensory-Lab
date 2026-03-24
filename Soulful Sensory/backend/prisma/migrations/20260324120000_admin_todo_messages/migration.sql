-- CreateTable
CREATE TABLE "admin_todo_messages" (
    "id" TEXT NOT NULL,
    "todo_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_todo_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_todo_messages_todo_id_idx" ON "admin_todo_messages"("todo_id");

-- AddForeignKey
ALTER TABLE "admin_todo_messages" ADD CONSTRAINT "admin_todo_messages_todo_id_fkey" FOREIGN KEY ("todo_id") REFERENCES "admin_todos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "admin_todo_messages" ADD CONSTRAINT "admin_todo_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
