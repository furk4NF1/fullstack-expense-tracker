CREATE TABLE wallets (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name VARCHAR(80) NOT NULL,
    opening_balance NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (opening_balance >= 0),
    is_default BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE UNIQUE INDEX uq_wallet_default ON wallets(owner_id) WHERE is_default;
CREATE UNIQUE INDEX uq_wallet_name ON wallets(owner_id, lower(name));
INSERT INTO wallets(owner_id, name, is_default) SELECT id, 'Genel hesap', TRUE FROM users;
ALTER TABLE expenses ADD COLUMN wallet_id BIGINT REFERENCES wallets(id);
UPDATE expenses e SET wallet_id = w.id FROM categories c, wallets w
WHERE e.category_id = c.id AND w.owner_id = c.owner_id AND w.is_default;
ALTER TABLE expenses ALTER COLUMN wallet_id SET NOT NULL;
CREATE INDEX idx_expenses_wallet ON expenses(wallet_id);
