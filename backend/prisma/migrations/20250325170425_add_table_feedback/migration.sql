-- AlterTable
ALTER TABLE "Client" ALTER COLUMN "dateOfRegistration" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Feedback" (
    "id" SERIAL NOT NULL,
    "coworkingId" INTEGER NOT NULL,
    "clientId" TEXT NOT NULL,
    "feedbackText" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "dateOfFeedback" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_coworkingId_fkey" FOREIGN KEY ("coworkingId") REFERENCES "Coworking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
