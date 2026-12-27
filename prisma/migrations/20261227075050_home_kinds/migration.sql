-- AlterTable
ALTER TABLE "homes" ADD COLUMN     "built" JSON NOT NULL DEFAULT '[]',
ADD COLUMN     "floorKind" TEXT NOT NULL DEFAULT 'tiles',
ADD COLUMN     "wallKind" TEXT NOT NULL DEFAULT 'panorama';

