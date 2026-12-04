ALTER TABLE products ADD COLUMN specifications JSONB NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN story TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN shipping_info TEXT NOT NULL DEFAULT '';
CREATE INDEX bids_auction_sequence ON bids(auction_id,sequence DESC);
