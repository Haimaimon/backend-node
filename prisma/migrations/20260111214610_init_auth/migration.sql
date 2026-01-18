-- CreateTable
CREATE TABLE "api_agents_user" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "firstName" TEXT NOT NULL DEFAULT '',
    "lastName" TEXT NOT NULL DEFAULT '',
    "totalCredits" INTEGER NOT NULL DEFAULT 100,
    "creditsUsed" INTEGER NOT NULL DEFAULT 0,
    "creditRefreshDate" TIMESTAMPTZ(6),
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "api_agents_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_agents_user_profile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verificationToken" TEXT,
    "verificationTokenCreatedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "api_agents_user_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_agents_password_reset_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "usedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_agents_password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_agents_user_username_key" ON "api_agents_user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "api_agents_user_email_key" ON "api_agents_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "api_agents_user_profile_userId_key" ON "api_agents_user_profile"("userId");

-- CreateIndex
CREATE INDEX "api_agents_password_reset_tokens_userId_idx" ON "api_agents_password_reset_tokens"("userId");

-- AddForeignKey
ALTER TABLE "api_agents_user_profile" ADD CONSTRAINT "api_agents_user_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_agents_password_reset_tokens" ADD CONSTRAINT "api_agents_password_reset_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "api_agents_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
