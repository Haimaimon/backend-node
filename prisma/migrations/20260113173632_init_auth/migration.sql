-- CreateTable
CREATE TABLE "FileAttachment" (
    "id" SERIAL NOT NULL,
    "userId" UUID NOT NULL,
    "agentId" UUID,
    "fileContent" BYTEA,
    "originalFilename" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL DEFAULT 0,
    "mimeType" TEXT NOT NULL DEFAULT 'application/octet-stream',
    "isTemporary" BOOLEAN NOT NULL DEFAULT false,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "extractedText" TEXT,
    "extractionStatus" TEXT NOT NULL DEFAULT 'pending',

    CONSTRAINT "FileAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trigger" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "agentId" TEXT,
    "workflowId" INTEGER,
    "triggerType" TEXT NOT NULL,
    "triggerSlug" TEXT,
    "message" TEXT NOT NULL,
    "output" JSONB,
    "cronExpression" TEXT,
    "timezone" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trigger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TriggerExecution" (
    "executionId" TEXT NOT NULL,
    "triggerId" INTEGER NOT NULL,
    "userEmail" TEXT NOT NULL,
    "executionTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "triggerMessage" TEXT NOT NULL,
    "executionTimeMs" INTEGER NOT NULL DEFAULT 0,
    "agentExecution" JSONB,
    "workflowExecution" JSONB,

    CONSTRAINT "TriggerExecution_pkey" PRIMARY KEY ("executionId")
);

-- CreateTable
CREATE TABLE "api_agents_agent" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "api_agents_agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflows" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FileAttachment_userId_idx" ON "FileAttachment"("userId");

-- CreateIndex
CREATE INDEX "FileAttachment_agentId_idx" ON "FileAttachment"("agentId");

-- CreateIndex
CREATE INDEX "FileAttachment_uploadedAt_idx" ON "FileAttachment"("uploadedAt");

-- CreateIndex
CREATE INDEX "FileAttachment_mimeType_idx" ON "FileAttachment"("mimeType");

-- CreateIndex
CREATE INDEX "Trigger_userId_idx" ON "Trigger"("userId");

-- CreateIndex
CREATE INDEX "Trigger_agentId_idx" ON "Trigger"("agentId");

-- CreateIndex
CREATE INDEX "Trigger_workflowId_idx" ON "Trigger"("workflowId");

-- CreateIndex
CREATE INDEX "Trigger_triggerType_idx" ON "Trigger"("triggerType");

-- CreateIndex
CREATE INDEX "Trigger_isEnabled_idx" ON "Trigger"("isEnabled");

-- CreateIndex
CREATE INDEX "TriggerExecution_triggerId_idx" ON "TriggerExecution"("triggerId");

-- CreateIndex
CREATE INDEX "TriggerExecution_executionTimestamp_idx" ON "TriggerExecution"("executionTimestamp");

-- CreateIndex
CREATE INDEX "TriggerExecution_status_idx" ON "TriggerExecution"("status");

-- CreateIndex
CREATE INDEX "api_agents_agent_userId_idx" ON "api_agents_agent"("userId");

-- AddForeignKey
ALTER TABLE "whatsapp_connections" ADD CONSTRAINT "whatsapp_connections_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "api_agents_agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileAttachment" ADD CONSTRAINT "FileAttachment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileAttachment" ADD CONSTRAINT "FileAttachment_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "api_agents_agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trigger" ADD CONSTRAINT "Trigger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trigger" ADD CONSTRAINT "Trigger_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "api_agents_agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trigger" ADD CONSTRAINT "Trigger_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TriggerExecution" ADD CONSTRAINT "TriggerExecution_triggerId_fkey" FOREIGN KEY ("triggerId") REFERENCES "Trigger"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_agents_agent" ADD CONSTRAINT "api_agents_agent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
