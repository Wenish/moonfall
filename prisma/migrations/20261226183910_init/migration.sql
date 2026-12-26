-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "data" JSON NOT NULL,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "player" TEXT NOT NULL,
    "salt" TEXT NOT NULL,
    "hash" TEXT NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "sessions" (
    "key" TEXT NOT NULL,
    "player" TEXT NOT NULL,
    "number" SERIAL NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "stock" (
    "card" TEXT NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "stock_pkey" PRIMARY KEY ("card")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_player_key" ON "accounts"("player");

-- CreateIndex
CREATE INDEX "sessions_player_number_idx" ON "sessions"("player", "number");

