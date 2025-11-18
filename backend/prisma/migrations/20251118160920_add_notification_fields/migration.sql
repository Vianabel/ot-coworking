-- AlterTable
ALTER TABLE "RentalRecord" ADD COLUMN     "endNotificationSent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notificationAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "startNotificationSent" BOOLEAN NOT NULL DEFAULT false;
