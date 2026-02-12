-- AlterTable
ALTER TABLE "RentalRecord" ADD COLUMN     "push15minAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "push30minAttempts" INTEGER NOT NULL DEFAULT 0;
