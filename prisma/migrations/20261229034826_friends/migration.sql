-- CreateTable
CREATE TABLE "bonds" (
    "id" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bonds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bonds_to_idx" ON "bonds"("to");

-- CreateIndex
CREATE UNIQUE INDEX "bonds_from_to_key" ON "bonds"("from", "to");

