-- ============================================================
-- Add 5 more stocks to an existing stock_trading_db database.
-- Safe to run more than once.
-- ============================================================

USE stock_trading_db;

INSERT INTO stocks (ticker, company_name, sector, exchange, current_price, dividend_yield, market_cap)
VALUES
('SBIN', 'State Bank of India', 'Financial Services', 'NSE', 839.6000, 1.65, 7500000000000.00),
('BHARTIARTL', 'Bharti Airtel Ltd', 'Telecommunication', 'NSE', 1426.8000, 0.58, 8600000000000.00),
('LT', 'Larsen & Toubro Ltd', 'Construction', 'NSE', 3652.4000, 0.78, 5020000000000.00),
('MARUTI', 'Maruti Suzuki India Ltd', 'Automobile', 'NSE', 12860.7500, 1.00, 4050000000000.00),
('SUNPHARMA', 'Sun Pharmaceutical Industries Ltd', 'Healthcare', 'NSE', 1568.3000, 0.85, 3760000000000.00)
ON DUPLICATE KEY UPDATE
    company_name = VALUES(company_name),
    sector = VALUES(sector),
    exchange = VALUES(exchange),
    current_price = VALUES(current_price),
    dividend_yield = VALUES(dividend_yield),
    market_cap = VALUES(market_cap);

INSERT INTO stock_price_history (stock_id, open_price, high_price, low_price, close_price, volume, recorded_at)
SELECT stock_id, current_price, current_price, current_price, current_price, 0, CURRENT_TIMESTAMP
FROM stocks
WHERE ticker IN ('SBIN', 'BHARTIARTL', 'LT', 'MARUTI', 'SUNPHARMA');

