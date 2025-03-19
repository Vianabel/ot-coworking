/*
  Warnings:

  - You are about to drop the column `categoryId` on the `FacilityType` table. All the data in the column will be lost.
  - You are about to drop the column `facilityType` on the `FacilityType` table. All the data in the column will be lost.
  - Added the required column `facilityCategoryId` to the `FacilityType` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "FacilityType" DROP CONSTRAINT "FacilityType_categoryId_fkey";

-- AlterTable
ALTER TABLE "FacilityType" DROP COLUMN "categoryId",
DROP COLUMN "facilityType",
ADD COLUMN     "facilityCategoryId" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "FacilityType" ADD CONSTRAINT "FacilityType_facilityCategoryId_fkey" FOREIGN KEY ("facilityCategoryId") REFERENCES "FacilityCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
