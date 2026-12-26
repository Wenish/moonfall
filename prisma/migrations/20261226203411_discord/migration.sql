-- CreateTable
CREATE TABLE "discord" (
    "id" TEXT NOT NULL,
    "player" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "discord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "discord_player_key" ON "discord"("player");

