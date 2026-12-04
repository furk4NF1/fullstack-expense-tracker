CREATE TABLE wallet_transfers (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    source_wallet_id BIGINT NOT NULL REFERENCES wallets(id),
    destination_wallet_id BIGINT NOT NULL REFERENCES wallets(id),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    transfer_date DATE NOT NULL,
    description VARCHAR(200) NOT NULL,
    request_id UUID NOT NULL,
    CONSTRAINT uq_transfer_request UNIQUE (owner_id, request_id),
    CHECK (source_wallet_id <> destination_wallet_id)
);
CREATE INDEX idx_transfers_owner_date ON wallet_transfers(owner_id, transfer_date DESC, id DESC);
