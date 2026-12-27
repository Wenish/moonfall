-- CreateTable
CREATE TABLE "nights" (
    "player" TEXT NOT NULL,
    "day" TEXT NOT NULL DEFAULT '',
    "step" INTEGER NOT NULL DEFAULT 0,
    "run" JSON NOT NULL,
    "used" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nights_pkey" PRIMARY KEY ("player","day")
);

-- CreateTable
CREATE TABLE "night_days" (
    "day" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,

    CONSTRAINT "night_days_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "night_scores" (
    "day" TEXT NOT NULL,
    "player" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "won" BOOLEAN NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "night_scores_pkey" PRIMARY KEY ("day","player")
);

-- CreateIndex
CREATE INDEX "night_scores_day_score_idx" ON "night_scores"("day", "score");

