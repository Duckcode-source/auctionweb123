ALTER TABLE users ADD COLUMN verified BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE auctions ADD COLUMN deposit_amount DECIMAL(18,0) NOT NULL DEFAULT 0;
ALTER TABLE bids ADD COLUMN sequence BIGSERIAL UNIQUE;
ALTER TABLE bids ADD COLUMN request_key UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX bids_request_key ON bids(bidder_id,request_key);
ALTER TABLE auctions ADD CONSTRAINT auction_money CHECK(starting_price>0 AND custom_increment>0 AND current_price>=starting_price AND deposit_amount>=0 AND deposit_amount<=starting_price);
ALTER TABLE auctions ADD CONSTRAINT auction_times CHECK(end_time>start_time);
ALTER TABLE bids ADD CONSTRAINT bid_positive CHECK(amount>0);
CREATE TABLE wallets (
 user_id UUID PRIMARY KEY REFERENCES users(id),
 balance DECIMAL(18,0) NOT NULL DEFAULT 0 CHECK(balance>=0),
 locked DECIMAL(18,0) NOT NULL DEFAULT 0 CHECK(locked>=0),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE deposits (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 auction_id UUID NOT NULL REFERENCES auctions(id),
 user_id UUID NOT NULL REFERENCES users(id),
 amount DECIMAL(18,0) NOT NULL CHECK(amount>=0),
 status VARCHAR(20) NOT NULL DEFAULT 'HELD' CHECK(status IN ('HELD','REFUNDED','APPLIED','FORFEITED')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(auction_id,user_id)
);
CREATE TABLE wallet_transactions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES wallets(user_id),
 auction_id UUID REFERENCES auctions(id),
 kind VARCHAR(30) NOT NULL CHECK(kind IN ('TOPUP','DEPOSIT_HOLD','DEPOSIT_REFUND','PAYMENT','SALE','FORFEIT')),
 amount DECIMAL(18,0) NOT NULL CHECK(amount>=0),
 request_key UUID NOT NULL UNIQUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX deposits_auction_status ON deposits(auction_id,status);
CREATE INDEX wallet_transactions_user_time ON wallet_transactions(user_id,created_at DESC);
INSERT INTO wallets(user_id) SELECT id FROM users;
