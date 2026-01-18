-- CreateTable
CREATE TABLE "twilio_phone_numbers" (
    "id" SERIAL NOT NULL,
    "phoneNumber" VARCHAR(20) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "description" VARCHAR(100) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "twilio_phone_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_connections" (
    "id" SERIAL NOT NULL,
    "userId" UUID NOT NULL,
    "agentId" TEXT,
    "phoneNumber" VARCHAR(20) NOT NULL,
    "twilioPhone" VARCHAR(20) NOT NULL DEFAULT '',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whatsapp_connections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "twilio_phone_numbers_phoneNumber_key" ON "twilio_phone_numbers"("phoneNumber");

-- CreateIndex
CREATE INDEX "twilio_phone_numbers_phoneNumber_idx" ON "twilio_phone_numbers"("phoneNumber");

-- CreateIndex
CREATE INDEX "whatsapp_connections_phoneNumber_idx" ON "whatsapp_connections"("phoneNumber");

-- CreateIndex
CREATE INDEX "whatsapp_connections_twilioPhone_idx" ON "whatsapp_connections"("twilioPhone");

-- CreateIndex
CREATE INDEX "whatsapp_connections_phoneNumber_twilioPhone_idx" ON "whatsapp_connections"("phoneNumber", "twilioPhone");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_connections_phoneNumber_twilioPhone_key" ON "whatsapp_connections"("phoneNumber", "twilioPhone");

-- AddForeignKey
ALTER TABLE "whatsapp_connections" ADD CONSTRAINT "whatsapp_connections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
