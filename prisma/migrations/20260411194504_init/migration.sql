-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('PENDING', 'ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "Subscription" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "repo" TEXT NOT NULL,
    "token" TEXT,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "last_seen_tag" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_token_key" ON "Subscription"("token");

-- CreateIndex
CREATE INDEX "Subscription_repo_idx" ON "Subscription"("repo");

-- CreateIndex
CREATE INDEX "Subscription_token_idx" ON "Subscription"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_email_repo_key" ON "Subscription"("email", "repo");
