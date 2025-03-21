/*
  Warnings:

  - A unique constraint covering the columns `[addres]` on the table `Location` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Location_addres_key" ON "Location"("addres");
