CREATE TYPE "PaymentOrderType" AS ENUM ('WALLET_TOP_UP', 'EVENT_REGISTRATION');
CREATE TYPE "PaymentOrderStatus" AS ENUM (
  'PENDING',
  'PROCESSING',
  'PAID',
  'FAILED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED'
);

CREATE TABLE "payment_orders" (
    "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "PaymentOrderType" NOT NULL,
  "status" "PaymentOrderStatus" NOT NULL DEFAULT 'PENDING',
  "amountCentimes" INTEGER NOT NULL,
  "currencyCode" TEXT NOT NULL DEFAULT '504',
  "provider" TEXT NOT NULL DEFAULT 'CMI',
  "packageId" TEXT,
    "eventRegistrationId" TEXT,
  "providerTransactionId" TEXT,
  "providerResponseCode" TEXT,
  "lastCallbackFingerprint" TEXT,
  "cancellationReason" TEXT,
  "refundReason" TEXT,
  "refundedAmountCentimes" INTEGER NOT NULL DEFAULT 0,
  "paidAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "refundRequestedAt" TIMESTAMP(3),
  "refundedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "payment_orders_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "transactions" ADD COLUMN "paymentOrderId" TEXT;

CREATE UNIQUE INDEX "payment_orders_orderId_key" ON "payment_orders"("orderId");
CREATE UNIQUE INDEX "payment_orders_eventRegistrationId_key" ON "payment_orders"("eventRegistrationId");
CREATE INDEX "payment_orders_userId_createdAt_idx" ON "payment_orders"("userId", "createdAt");
CREATE INDEX "payment_orders_status_createdAt_idx" ON "payment_orders"("status", "createdAt");
CREATE INDEX "payment_orders_providerTransactionId_idx" ON "payment_orders"("providerTransactionId");
CREATE INDEX "transactions_paymentOrderId_idx" ON "transactions"("paymentOrderId");

ALTER TABLE "payment_orders"
  ADD CONSTRAINT "payment_orders_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payment_orders"
  ADD CONSTRAINT "payment_orders_eventRegistrationId_fkey"
  FOREIGN KEY ("eventRegistrationId") REFERENCES "event_registrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_paymentOrderId_fkey"
  FOREIGN KEY ("paymentOrderId") REFERENCES "payment_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "payment_orders" (
  "id",
  "orderId",
  "userId",
  "type",
  "status",
  "amountCentimes",
  "currencyCode",
  "packageId",
  "createdAt",
  "updatedAt"
)
SELECT
    gen_random_uuid()::text,
  t."cmiOrderId",
  w."userId",
  'WALLET_TOP_UP'::"PaymentOrderType",
  'PENDING'::"PaymentOrderStatus",
  t."amount",
  '504',
  CASE t."amount"
    WHEN 5000 THEN 'starter'
    WHEN 10000 THEN 'regular'
    WHEN 15000 THEN 'premium'
    ELSE NULL
  END,
  t."createdAt",
  t."createdAt"
FROM "transactions" t
JOIN "wallets" w ON w."id" = t."walletId"
WHERE t."type" = 'PURCHASE'
  AND t."cmiOrderId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "payment_orders" po WHERE po."orderId" = t."cmiOrderId"
  );

UPDATE "transactions" t
SET "paymentOrderId" = po."id"
FROM "payment_orders" po
WHERE t."cmiOrderId" = po."orderId"
  AND t."cmiOrderId" IS NOT NULL;

INSERT INTO "payment_orders" (
  "id",
  "orderId",
  "userId",
  "type",
  "status",
  "amountCentimes",
  "currencyCode",
  "eventRegistrationId",
  "createdAt",
  "updatedAt"
)
SELECT
    gen_random_uuid()::text,
  er."cmiOrderId",
  er."userId",
  'EVENT_REGISTRATION'::"PaymentOrderType",
  CASE
    WHEN er."status" = 'CONFIRMED' THEN 'PAID'::"PaymentOrderStatus"
    WHEN er."status" = 'CANCELLED' THEN 'CANCELLED'::"PaymentOrderStatus"
    ELSE 'PENDING'::"PaymentOrderStatus"
  END,
  e."price",
  '504',
  er."id",
  er."createdAt",
  er."updatedAt"
FROM "event_registrations" er
JOIN "events" e ON e."id" = er."eventId"
WHERE er."cmiOrderId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "payment_orders" po WHERE po."orderId" = er."cmiOrderId"
  );
