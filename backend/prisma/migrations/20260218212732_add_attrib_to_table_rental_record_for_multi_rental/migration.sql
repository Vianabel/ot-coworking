-- AlterTable
ALTER TABLE "RentalRecord" ADD COLUMN     "cancellationFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "isMultiDay" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "originalAmount" DOUBLE PRECISION,
ADD COLUMN     "refundDeadline" TIMESTAMP(3);
