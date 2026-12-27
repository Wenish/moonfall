-- CreateTable
CREATE TABLE "homes" (
    "id" TEXT NOT NULL,
    "player" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "layout" TEXT NOT NULL,
    "access" TEXT NOT NULL DEFAULT 'open',
    "pieces" JSON NOT NULL,
    "used" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "homes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "homes_player_idx" ON "homes"("player");

-- CreateIndex
CREATE INDEX "homes_access_used_idx" ON "homes"("access", "used");

