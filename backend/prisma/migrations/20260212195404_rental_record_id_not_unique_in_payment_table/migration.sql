-- DropIndex
DROP INDEX "Payment_rentalRecordId_key";

-- CreateIndex
CREATE INDEX "Payment_rentalRecordId_idx" ON "Payment"("rentalRecordId");
