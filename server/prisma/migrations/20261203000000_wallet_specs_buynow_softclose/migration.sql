-- AlterTable
ALTER TABLE "users" ADD COLUMN "balance" DECIMAL(18,0) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "products" ADD COLUMN "specifications" JSONB;

-- AlterTable
ALTER TABLE "auctions" ADD COLUMN "buy_now_price" DECIMAL(18,0),
ADD COLUMN "soft_close_seconds" INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" VARCHAR(40) NOT NULL,
    "amount" DECIMAL(18,0) NOT NULL,
    "balance_after" DECIMAL(18,0) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    "description" TEXT,
    "reference_id" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wallet_transactions_user_id_created_at_idx" ON "wallet_transactions"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain constraints that Prisma schema currently cannot express.
ALTER TABLE "auctions"
  ADD CONSTRAINT "auctions_buy_now_price_positive_check" CHECK ("buy_now_price" IS NULL OR "buy_now_price" > 0);

ALTER TABLE "users"
  ADD CONSTRAINT "users_balance_nonnegative_check" CHECK ("balance" >= 0);
