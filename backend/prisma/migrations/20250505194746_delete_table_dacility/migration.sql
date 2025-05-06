/*
  Warnings:

  - You are about to drop the `Facilities` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Facilities" DROP CONSTRAINT "Facilities_coworkingId_fkey";

-- DropForeignKey
ALTER TABLE "Facilities" DROP CONSTRAINT "Facilities_facilityTypeId_fkey";

-- DropTable
DROP TABLE "Facilities";

-- CreateTable
CREATE TABLE "_CoworkingToFacilityType" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CoworkingToFacilityType_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CoworkingToFacilityType_B_index" ON "_CoworkingToFacilityType"("B");

-- AddForeignKey
ALTER TABLE "_CoworkingToFacilityType" ADD CONSTRAINT "_CoworkingToFacilityType_A_fkey" FOREIGN KEY ("A") REFERENCES "Coworking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CoworkingToFacilityType" ADD CONSTRAINT "_CoworkingToFacilityType_B_fkey" FOREIGN KEY ("B") REFERENCES "FacilityType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
