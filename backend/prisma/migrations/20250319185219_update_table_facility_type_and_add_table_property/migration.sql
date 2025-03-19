/*
  Warnings:

  - You are about to drop the column `size` on the `FacilityType` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FacilityType" DROP COLUMN "size";

-- CreateTable
CREATE TABLE "Property" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "facilityTypeId" INTEGER NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_facilityTypeId_fkey" FOREIGN KEY ("facilityTypeId") REFERENCES "FacilityType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
