-- ============================================================
-- Sample data for stock_trading_db
-- Run schema.sql first, then this file.
-- ============================================================

USE stock_trading_db;

INSERT INTO users (full_name, email, password_hash, phone_number, date_of_birth, kyc_status, two_factor_enabled)
VALUES
('Aarav Sharma', 'aarav@example.com', 'hashed_password_1', '+919876543210', '2001-04-12', 'verified', TRUE),
('Maya Patel', 'maya@example.com', 'hashed_password_2', '+919812345678', '2000-09-18', 'verified', FALSE),
('Rohan Mehta', 'rohan@example.com', 'hashed_password_3', '+919700001111', '1999-12-03', 'pending', FALSE);

INSERT INTO accounts (user_id, account_name, account_type, membership_tier, cash_balance, currency_code)
VALUES
(1, 'Aarav Personal Portfolio', 'personal', 'premium', 250000.00, 'INR'),
(1, 'Family Long Term Fund', 'family', 'basic', 150000.00, 'INR'),
(2, 'Maya Trading Account', 'personal', 'basic', 90000.00, 'INR'),
(3, 'Rohan Business Portfolio', 'business', 'premium', 500000.00, 'INR');

INSERT INTO account_settings (account_id, preferred_notification_channel, price_alert_enabled, trade_confirmation_enabled, monthly_statement_enabled)
VALUES
(1, 'email', TRUE, TRUE, TRUE),
(2, 'sms', TRUE, TRUE, TRUE),
(3, 'push', TRUE, TRUE, FALSE),
(4, 'in_app', TRUE, TRUE, TRUE);

INSERT INTO stocks (ticker, company_name, sector, exchange, current_price, dividend_yield, market_cap)
VALUES
('RELIANCE', 'Reliance Industries Ltd', 'Energy', 'NSE', 2920.5000, 0.35, 19750000000000.00),
('TCS', 'Tata Consultancy Services Ltd', 'Information Technology', 'NSE', 3845.7500, 1.20, 14000000000000.00),
('HDFCBANK', 'HDFC Bank Ltd', 'Financial Services', 'NSE', 1688.4000, 1.10, 12800000000000.00),
('INFY', 'Infosys Ltd', 'Information Technology', 'NSE', 1512.2500, 2.30, 6250000000000.00),
('ITC', 'ITC Ltd', 'Consumer Goods', 'NSE', 438.9000, 3.05, 5480000000000.00),
('SBIN', 'State Bank of India', 'Financial Services', 'NSE', 839.6000, 1.65, 7500000000000.00),
('BHARTIARTL', 'Bharti Airtel Ltd', 'Telecommunication', 'NSE', 1426.8000, 0.58, 8600000000000.00),
('LT', 'Larsen & Toubro Ltd', 'Construction', 'NSE', 3652.4000, 0.78, 5020000000000.00),
('MARUTI', 'Maruti Suzuki India Ltd', 'Automobile', 'NSE', 12860.7500, 1.00, 4050000000000.00),
('SUNPHARMA', 'Sun Pharmaceutical Industries Ltd', 'Healthcare', 'NSE', 1568.3000, 0.85, 3760000000000.00);

INSERT INTO stock_price_history (stock_id, open_price, high_price, low_price, close_price, volume, recorded_at)
VALUES
(1, 2880.0000, 2935.0000, 2875.5000, 2920.5000, 8650000, '2026-06-18 15:30:00'),
(2, 3810.0000, 3860.0000, 3798.0000, 3845.7500, 2100000, '2026-06-18 15:30:00'),
(3, 1660.0000, 1695.0000, 1651.0000, 1688.4000, 7200000, '2026-06-18 15:30:00'),
(4, 1498.0000, 1525.0000, 1489.5000, 1512.2500, 5100000, '2026-06-18 15:30:00'),
(5, 431.0000, 441.0000, 429.2500, 438.9000, 11200000, '2026-06-18 15:30:00'),
(6, 826.0000, 844.0000, 821.2500, 839.6000, 15800000, '2026-06-18 15:30:00'),
(7, 1433.0000, 1440.0000, 1418.0000, 1426.8000, 4300000, '2026-06-18 15:30:00'),
(8, 3615.0000, 3670.0000, 3598.0000, 3652.4000, 1800000, '2026-06-18 15:30:00'),
(9, 12920.0000, 12980.0000, 12795.0000, 12860.7500, 620000, '2026-06-18 15:30:00'),
(10, 1550.0000, 1577.0000, 1542.5000, 1568.3000, 3700000, '2026-06-18 15:30:00');

INSERT INTO stock_news (stock_id, headline, summary, source, article_url, published_at)
VALUES
(1, 'Reliance announces expansion plan', 'Company updates investors about new growth initiatives.', 'Market Daily', 'https://example.com/reliance-expansion', '2026-06-18 09:15:00'),
(2, 'TCS wins large technology contract', 'The company reported a multi-year enterprise services deal.', 'Tech Markets', 'https://example.com/tcs-contract', '2026-06-18 10:00:00'),
(3, 'HDFC Bank reports steady loan growth', 'Banking sector analysts note stable quarterly growth.', 'Finance Wire', 'https://example.com/hdfc-growth', '2026-06-18 11:30:00');

INSERT INTO fee_structures (membership_tier, fee_type, fee_value, min_transaction_volume, effective_from)
VALUES
('basic', 'flat', 20.0000, 0.00, '2026-01-01'),
('premium', 'flat', 10.0000, 0.00, '2026-01-01'),
('premium', 'percentage', 0.0500, 100000.00, '2026-01-01');

INSERT INTO watchlists (account_id, name)
VALUES
(1, 'Core Stocks'),
(1, 'IT Watchlist'),
(3, 'Dividend Picks');

INSERT INTO watchlist_items (watchlist_id, stock_id, notes)
VALUES
(1, 1, 'Track energy sector movement'),
(1, 3, 'Banking exposure'),
(2, 2, 'Large cap IT'),
(2, 4, 'Compare with TCS'),
(3, 5, 'High dividend yield');

INSERT INTO price_alerts (account_id, stock_id, condition_type, threshold_value)
VALUES
(1, 1, 'price_above', 3000.0000),
(1, 4, 'price_below', 1450.0000),
(3, 5, 'price_above', 460.0000);

INSERT INTO orders (account_id, stock_id, order_side, order_type, quantity, limit_price, status)
VALUES
(1, 1, 'buy', 'market', 10, NULL, 'pending'),
(1, 2, 'buy', 'market', 5, NULL, 'pending'),
(3, 5, 'buy', 'limit', 100, 440.0000, 'pending');

INSERT INTO transactions (order_id, executed_price, quantity_executed, fee_amount, tax_amount)
VALUES
(1, 2920.5000, 10, 10.00, 5.00),
(2, 3845.7500, 5, 10.00, 4.00),
(3, 438.9000, 100, 20.00, 8.00);

UPDATE orders SET status = 'filled' WHERE order_id IN (1, 2, 3);

INSERT INTO holdings (account_id, stock_id, quantity, avg_purchase_price)
VALUES
(1, 1, 10, 2920.5000),
(1, 2, 5, 3845.7500),
(3, 5, 100, 438.9000);

UPDATE accounts
SET cash_balance = cash_balance - 29205.00 - 10.00 - 5.00 - 19228.75 - 10.00 - 4.00
WHERE account_id = 1;

UPDATE accounts
SET cash_balance = cash_balance - 43890.00 - 20.00 - 8.00
WHERE account_id = 3;

INSERT INTO portfolio_snapshots (
    account_id,
    total_market_value,
    total_cost_basis,
    profit_loss,
    snapshot_date
)
SELECT
    h.account_id,
    SUM(h.quantity * s.current_price),
    SUM(h.quantity * h.avg_purchase_price),
    SUM(h.quantity * (s.current_price - h.avg_purchase_price)),
    '2026-06-18'
FROM holdings h
JOIN stocks s ON s.stock_id = h.stock_id
WHERE h.account_id IN (1, 3)
GROUP BY h.account_id;

INSERT INTO invoices (account_id, period_start, period_end, total_fees, total_taxes, total_trades)
VALUES
(1, '2026-06-01', '2026-06-30', 20.00, 9.00, 2),
(3, '2026-06-01', '2026-06-30', 20.00, 8.00, 1);
