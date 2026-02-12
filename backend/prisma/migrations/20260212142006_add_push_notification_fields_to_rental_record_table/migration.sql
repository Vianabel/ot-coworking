-- AlterTable
ALTER TABLE "RentalRecord" ADD COLUMN     "push15minSent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "push30minSent" BOOLEAN NOT NULL DEFAULT false;
