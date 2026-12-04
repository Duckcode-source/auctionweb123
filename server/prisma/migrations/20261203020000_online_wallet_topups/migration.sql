CREATE TABLE wallet_topups (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES users(id),
 provider VARCHAR(32) NOT NULL DEFAULT 'VNPAY_SANDBOX' CHECK(provider='VNPAY_SANDBOX'),
 amount NUMERIC(18,0) NOT NULL CHECK(amount>=5000 AND amount<=100000000),
 status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED')),
 request_key UUID NOT NULL,
 merchant_ref VARCHAR(100) NOT NULL UNIQUE,
 provider_transaction_id VARCHAR(100) UNIQUE,
 checkout_url TEXT NOT NULL,
 response_code VARCHAR(10),
 bank_code VARCHAR(30),
 paid_at TIMESTAMPTZ,
 expires_at TIMESTAMPTZ NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(user_id,request_key)
);
CREATE INDEX wallet_topups_user_time ON wallet_topups(user_id,created_at DESC);
CREATE INDEX wallet_topups_status_expiry ON wallet_topups(status,expires_at);
CREATE TABLE wallet_topup_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 topup_id UUID NOT NULL REFERENCES wallet_topups(id),
 event_key VARCHAR(64) NOT NULL,
 response_code VARCHAR(10) NOT NULL,
 payload JSONB NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(topup_id,event_key)
);
ALTER TABLE wallet_transactions ADD COLUMN topup_id UUID UNIQUE REFERENCES wallet_topups(id);
