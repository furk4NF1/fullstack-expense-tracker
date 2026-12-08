ALTER TABLE recurring_transactions ADD COLUMN wallet_id BIGINT REFERENCES wallets(id);
UPDATE recurring_transactions r SET wallet_id = w.id
FROM categories c, wallets w
WHERE r.category_id = c.id AND w.owner_id = c.owner_id AND w.is_default;
ALTER TABLE recurring_transactions ALTER COLUMN wallet_id SET NOT NULL;
CREATE INDEX idx_recurring_wallet ON recurring_transactions(wallet_id);
