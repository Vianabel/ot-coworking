/*
  Warnings:

  - You are about to drop the `_CoworkingToFacilityType` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_CoworkingToFacilityType" DROP CONSTRAINT "_CoworkingToFacilityType_A_fkey";

-- DropForeignKey
ALTER TABLE "_CoworkingToFacilityType" DROP CONSTRAINT "_CoworkingToFacilityType_B_fkey";

-- DropTable
DROP TABLE "_CoworkingToFacilityType";

-- CreateTable
CREATE TABLE "FacilityToCoworking" (
    "id" SERIAL NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "coworkingId" INTEGER NOT NULL,
    "facilityTypeId" INTEGER NOT NULL,

    CONSTRAINT "FacilityToCoworking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FacilityToCoworking_coworkingId_facilityTypeId_key" ON "FacilityToCoworking"("coworkingId", "facilityTypeId");

-- AddForeignKey
ALTER TABLE "FacilityToCoworking" ADD CONSTRAINT "FacilityToCoworking_coworkingId_fkey" FOREIGN KEY ("coworkingId") REFERENCES "Coworking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacilityToCoworking" ADD CONSTRAINT "FacilityToCoworking_facilityTypeId_fkey" FOREIGN KEY ("facilityTypeId") REFERENCES "FacilityType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
