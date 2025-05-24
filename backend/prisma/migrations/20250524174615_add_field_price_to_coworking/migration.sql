/*
  Warnings:

  - You are about to drop the `Pricing` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Pricing" DROP CONSTRAINT "Pricing_coworkingId_fkey";

-- AlterTable
ALTER TABLE "Coworking" ADD COLUMN     "price" DOUBLE PRECISION NOT NULL DEFAULT 10.0;

-- DropTable
DROP TABLE "Pricing";
