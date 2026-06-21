-- ============================================================
-- Stock Trading DBMS Project - MySQL 8.x Schema
-- ============================================================
-- Covers users, accounts, trading, portfolio, watchlists,
-- market data, billing, notifications, triggers, procedures,
-- and reporting views.
-- ============================================================

DROP DATABASE IF EXISTS stock_trading_db;
CREATE DATABASE stock_trading_db;
USE stock_trading_db;

-- ============================================================
-- 1. Identity And Accounts
-- ============================================================

CREATE TABLE users (
    user_id             INT AUTO_INCREMENT PRIMARY KEY,
    full_name           VARCHAR(100) NOT NULL,
    email               VARCHAR(150) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    phone_number        VARCHAR(20),
    date_of_birth       DATE,
    kyc_status          ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
    two_factor_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE accounts (
    account_id       INT AUTO_INCREMENT PRIMARY KEY,
    user_id          INT NOT NULL,
    account_name     VARCHAR(100) NOT NULL,
    account_type     ENUM('personal','family','business') NOT NULL DEFAULT 'personal',
    membership_tier  ENUM('basic','premium') NOT NULL DEFAULT 'basic',
    cash_balance     DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    currency_code    CHAR(3) NOT NULL DEFAULT 'USD',
    opened_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at        TIMESTAMP NULL,
    CONSTRAINT fk_accounts_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_accounts_cash_balance CHECK (cash_balance >= 0)
);

CREATE TABLE account_settings (
    setting_id                      INT AUTO_INCREMENT PRIMARY KEY,
    account_id                      INT NOT NULL UNIQUE,
    preferred_notification_channel  ENUM('email','sms','push','in_app') NOT NULL DEFAULT 'email',
    price_alert_enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    trade_confirmation_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
    monthly_statement_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at                      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_settings_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============================================================
-- 2. Stocks And Market Data
-- ============================================================

CREATE TABLE stocks (
    stock_id        INT AUTO_INCREMENT PRIMARY KEY,
    ticker          VARCHAR(10) NOT NULL UNIQUE,
    company_name    VARCHAR(150) NOT NULL,
    sector          VARCHAR(80),
    exchange        VARCHAR(50),
    current_price   DECIMAL(12,4) NOT NULL,
    dividend_yield  DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    market_cap      DECIMAL(20,2),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_updated    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_stocks_current_price CHECK (current_price >= 0),
    CONSTRAINT chk_stocks_dividend_yield CHECK (dividend_yield >= 0)
);

CREATE TABLE stock_price_history (
    history_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    stock_id     INT NOT NULL,
    open_price   DECIMAL(12,4) NOT NULL,
    high_price   DECIMAL(12,4) NOT NULL,
    low_price    DECIMAL(12,4) NOT NULL,
    close_price  DECIMAL(12,4) NOT NULL,
    volume       BIGINT NOT NULL DEFAULT 0,
    recorded_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_history_prices CHECK (
        open_price >= 0 AND high_price >= 0 AND low_price >= 0 AND close_price >= 0
    ),
    CONSTRAINT chk_history_volume CHECK (volume >= 0),
    INDEX idx_history_stock_time (stock_id, recorded_at)
);

CREATE TABLE stock_news (
    news_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    stock_id      INT NOT NULL,
    headline      VARCHAR(255) NOT NULL,
    summary       TEXT,
    source        VARCHAR(100),
    article_url   VARCHAR(500),
    published_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_news_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_news_stock_published (stock_id, published_at)
);

-- ============================================================
-- 3. Trading
-- ============================================================

CREATE TABLE orders (
    order_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT NOT NULL,
    stock_id      INT NOT NULL,
    order_side    ENUM('buy','sell') NOT NULL,
    order_type    ENUM('market','limit','stop') NOT NULL,
    quantity      INT NOT NULL,
    limit_price   DECIMAL(12,4) NULL,
    stop_price    DECIMAL(12,4) NULL,
    status        ENUM('pending','partially_filled','filled','cancelled','rejected') NOT NULL DEFAULT 'pending',
    rejection_reason VARCHAR(255),
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_orders_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_orders_quantity CHECK (quantity > 0),
    CONSTRAINT chk_orders_limit_price CHECK (limit_price IS NULL OR limit_price >= 0),
    CONSTRAINT chk_orders_stop_price CHECK (stop_price IS NULL OR stop_price >= 0),
    INDEX idx_orders_account_status (account_id, status),
    INDEX idx_orders_stock_created (stock_id, created_at)
);

CREATE TABLE transactions (
    transaction_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id           BIGINT NOT NULL,
    executed_price     DECIMAL(12,4) NOT NULL,
    quantity_executed  INT NOT NULL,
    fee_amount         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_amount         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    executed_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_transactions_order
        FOREIGN KEY (order_id) REFERENCES orders(order_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_transactions_price CHECK (executed_price >= 0),
    CONSTRAINT chk_transactions_quantity CHECK (quantity_executed > 0),
    CONSTRAINT chk_transactions_fee CHECK (fee_amount >= 0),
    CONSTRAINT chk_transactions_tax CHECK (tax_amount >= 0),
    INDEX idx_transactions_order (order_id),
    INDEX idx_transactions_executed_at (executed_at)
);

-- ============================================================
-- 4. Portfolio
-- ============================================================

CREATE TABLE holdings (
    holding_id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id          INT NOT NULL,
    stock_id            INT NOT NULL,
    quantity            INT NOT NULL DEFAULT 0,
    avg_purchase_price  DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_holdings_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_holdings_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT uq_holdings_account_stock UNIQUE (account_id, stock_id),
    CONSTRAINT chk_holdings_quantity CHECK (quantity >= 0),
    CONSTRAINT chk_holdings_avg_price CHECK (avg_purchase_price >= 0),
    INDEX idx_holdings_account (account_id)
);

CREATE TABLE portfolio_snapshots (
    snapshot_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id          INT NOT NULL,
    total_market_value  DECIMAL(15,2) NOT NULL,
    total_cost_basis    DECIMAL(15,2) NOT NULL,
    profit_loss         DECIMAL(15,2) NOT NULL,
    snapshot_date       DATE NOT NULL,
    CONSTRAINT fk_snapshots_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_snapshot_account_date UNIQUE (account_id, snapshot_date)
);

-- ============================================================
-- 5. Watchlists And Alerts
-- ============================================================

CREATE TABLE watchlists (
    watchlist_id  INT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT NOT NULL,
    name          VARCHAR(100) NOT NULL DEFAULT 'My Watchlist',
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_watchlists_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_watchlists_account (account_id)
);

CREATE TABLE watchlist_items (
    watchlist_id  INT NOT NULL,
    stock_id      INT NOT NULL,
    notes         VARCHAR(255),
    added_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (watchlist_id, stock_id),
    CONSTRAINT fk_witems_watchlist
        FOREIGN KEY (watchlist_id) REFERENCES watchlists(watchlist_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_witems_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE price_alerts (
    alert_id         INT AUTO_INCREMENT PRIMARY KEY,
    account_id       INT NOT NULL,
    stock_id         INT NOT NULL,
    condition_type   ENUM('price_above','price_below','percent_change') NOT NULL,
    threshold_value  DECIMAL(12,4) NOT NULL,
    is_triggered     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    triggered_at     TIMESTAMP NULL,
    CONSTRAINT fk_alerts_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_alerts_stock
        FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_alerts_threshold CHECK (threshold_value >= 0),
    INDEX idx_alerts_account_triggered (account_id, is_triggered)
);

-- ============================================================
-- 6. Billing And Notifications
-- ============================================================

CREATE TABLE fee_structures (
    fee_structure_id        INT AUTO_INCREMENT PRIMARY KEY,
    membership_tier         ENUM('basic','premium') NOT NULL,
    fee_type                ENUM('flat','percentage') NOT NULL,
    fee_value               DECIMAL(10,4) NOT NULL,
    min_transaction_volume  DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    effective_from          DATE NOT NULL,
    effective_to            DATE NULL,
    CONSTRAINT chk_fee_value CHECK (fee_value >= 0),
    CONSTRAINT chk_fee_min_volume CHECK (min_transaction_volume >= 0)
);

CREATE TABLE invoices (
    invoice_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id    INT NOT NULL,
    period_start  DATE NOT NULL,
    period_end    DATE NOT NULL,
    total_fees    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_taxes   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_trades  INT NOT NULL DEFAULT 0,
    generated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_invoices_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_invoice_period CHECK (period_end >= period_start),
    CONSTRAINT uq_invoice_account_period UNIQUE (account_id, period_start, period_end)
);

CREATE TABLE notifications (
    notification_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id         INT NOT NULL,
    notification_type  ENUM('trade','market_alert','portfolio_update','billing','system') NOT NULL,
    title              VARCHAR(150),
    message            TEXT NOT NULL,
    is_read            BOOLEAN NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_account
        FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_notifications_account_read (account_id, is_read)
);

-- ============================================================
-- 7. Reporting Views
-- ============================================================

CREATE VIEW v_account_portfolio AS
SELECT
    a.account_id,
    a.account_name,
    u.full_name,
    h.stock_id,
    s.ticker,
    s.company_name,
    h.quantity,
    h.avg_purchase_price,
    s.current_price,
    ROUND(h.quantity * s.current_price, 2) AS market_value,
    ROUND(h.quantity * h.avg_purchase_price, 2) AS cost_basis,
    ROUND(h.quantity * (s.current_price - h.avg_purchase_price), 2) AS unrealized_profit_loss
FROM accounts a
JOIN users u ON u.user_id = a.user_id
JOIN holdings h ON h.account_id = a.account_id
JOIN stocks s ON s.stock_id = h.stock_id;

CREATE VIEW v_account_summary AS
SELECT
    a.account_id,
    a.account_name,
    u.full_name,
    a.cash_balance,
    IFNULL(SUM(h.quantity * s.current_price), 0.00) AS invested_value,
    a.cash_balance + IFNULL(SUM(h.quantity * s.current_price), 0.00) AS total_account_value
FROM accounts a
JOIN users u ON u.user_id = a.user_id
LEFT JOIN holdings h ON h.account_id = a.account_id
LEFT JOIN stocks s ON s.stock_id = h.stock_id
GROUP BY a.account_id, a.account_name, u.full_name, a.cash_balance;
