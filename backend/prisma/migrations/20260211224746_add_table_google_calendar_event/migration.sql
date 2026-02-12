-- CreateTable
CREATE TABLE "GoogleCalendarEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rentalRecordId" INTEGER NOT NULL,
    "googleEventId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoogleCalendarEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GoogleCalendarEvent_rentalRecordId_key" ON "GoogleCalendarEvent"("rentalRecordId");

-- CreateIndex
CREATE INDEX "GoogleCalendarEvent_userId_idx" ON "GoogleCalendarEvent"("userId");

-- AddForeignKey
ALTER TABLE "GoogleCalendarEvent" ADD CONSTRAINT "GoogleCalendarEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoogleCalendarEvent" ADD CONSTRAINT "GoogleCalendarEvent_rentalRecordId_fkey" FOREIGN KEY ("rentalRecordId") REFERENCES "RentalRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
