# Stock Trading DBMS Project

This project contains a normalized MySQL database for a stock trading and portfolio management system. It is designed for a DBMS course project and demonstrates primary keys, foreign keys, constraints, indexes, triggers, stored procedures, and reporting views.

## Files

- `schema.sql`: creates the complete `stock_trading_db` database.
- `sample_data.sql`: inserts demo users, stocks, orders, transactions, alerts, watchlists, snapshots, and invoices.
- `add_more_stocks.sql`: adds five extra stocks to an existing database without dropping tables.
- `DATA_DICTIONARY.md`: lists every table attribute with datatype, key/constraint details, and description.
- `server/`: Express API for dashboard, stock, and order endpoints.
- `src/`: React website for the stock trading dashboard.

## Website Setup

Install dependencies:

```bash
npm install
```

Start the API and React website together:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

The API runs at:

```text
http://127.0.0.1:4000/api
```

By default, the website uses demo data from the Node server. To connect MySQL, copy `.env.example` to `.env`, add your MySQL password, then run the SQL files below.

For your current SQLTools connection, the app expects:

```text
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_DATABASE=stock_trading_db
```

Set `MYSQL_PASSWORD` in `.env` to the same password you enter when SQLTools prompts you. Then restart the API with `npm run dev` and check:

```text
http://127.0.0.1:4000/api/health
```

When connected correctly, it returns `"database":"mysql"`.

## Live Market Simulation

The website simulates real-time stock movement every few seconds. The frontend calls:

```text
POST http://127.0.0.1:4000/api/market/tick
```

That endpoint changes each stock price up or down, updates `stocks.current_price`, and inserts a new row into `stock_price_history`.

## Deploy From GitHub

The simplest deployment is one Node web service that serves both the API and the built React frontend.

Recommended setup:

- Web service: Render
- MySQL database: Railway, Aiven, PlanetScale, or any hosted MySQL provider

Render settings:

```text
Build Command: npm install && npm run build
Start Command: npm start
```

Environment variables:

```text
PORT=10000
JWT_SECRET=use_any_long_random_secret
MYSQL_HOST=your_mysql_host
MYSQL_PORT=3306
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=stock_trading_db
```

After creating the hosted MySQL database, run `schema.sql`, then `sample_data.sql`, then optionally `add_more_stocks.sql` using the provider's SQL console or a MySQL client.

## How To Run

```sql
SOURCE schema.sql;
SOURCE sample_data.sql;
```

Or from a terminal:

```bash
mysql -u root -p < schema.sql
mysql -u root -p stock_trading_db < sample_data.sql
```

## Table Summary

| Table | Purpose |
| --- | --- |
| `users` | Stores login identity, profile, KYC status, and security settings. |
| `accounts` | Stores each user-owned trading account with account type, tier, currency, and cash balance. |
| `account_settings` | Stores one-to-one notification and statement preferences for each account. |
| `stocks` | Master stock reference table with ticker, company, sector, exchange, and current price. |
| `stock_price_history` | Stores historical OHLC prices and volume for charts and analytics. |
| `stock_news` | Stores news items connected to stocks. |
| `orders` | Stores buy/sell order requests, order type, quantity, status, and optional limit/stop prices. |
| `transactions` | Stores actual order executions, including price, executed quantity, fees, and tax. |
| `holdings` | Stores live portfolio quantity and average purchase price per account and stock. |
| `portfolio_snapshots` | Stores daily/periodic account value, cost basis, and profit/loss. |
| `watchlists` | Stores named watchlists for accounts. |
| `watchlist_items` | Junction table connecting watchlists and stocks. |
| `price_alerts` | Stores account-specific stock alert rules. |
| `fee_structures` | Stores fee rules for basic and premium tiers. |
| `invoices` | Stores account billing statements for a date period. |
| `notifications` | Stores system, trade, billing, and alert messages. |

## Important Design Choices

- Money values use `DECIMAL`, not `FLOAT`, to avoid financial rounding errors.
- `orders` and `transactions` are separate so partial fills, pending orders, cancelled orders, and rejected orders can be modeled correctly.
- `holdings` is a live summary table. The `trg_transactions_after_insert` trigger updates holdings and cash balance after each transaction.
- `watchlist_items` uses a composite primary key because the same stock should not appear twice in the same watchlist.
- Common query paths have indexes, such as account order status, transaction order lookup, stock history by time, and unread notifications.

## Main Relationships

- One `user` can have many `accounts`.
- One `account` has one `account_settings` row.
- One `account` can place many `orders`.
- One `order` can have many `transactions`.
- One `account` can have many `holdings`.
- One `stock` can appear in many `holdings`, `orders`, watchlists, alerts, news records, and price history records.
- One `watchlist` can contain many `stocks`, and one `stock` can belong to many watchlists through `watchlist_items`.

## Useful Demo Queries

Portfolio value by account:

```sql
SELECT * FROM v_account_summary;
```

Detailed holdings:

```sql
SELECT * FROM v_account_portfolio WHERE account_id = 1;
```

Open orders:

```sql
SELECT
    o.order_id,
    a.account_name,
    s.ticker,
    o.order_side,
    o.order_type,
    o.quantity,
    o.status,
    o.created_at
FROM orders o
JOIN accounts a ON a.account_id = o.account_id
JOIN stocks s ON s.stock_id = o.stock_id
WHERE o.status IN ('pending', 'partially_filled');
```

Profit/loss by sector:

```sql
SELECT
    s.sector,
    ROUND(SUM(h.quantity * s.current_price), 2) AS market_value,
    ROUND(SUM(h.quantity * h.avg_purchase_price), 2) AS cost_basis,
    ROUND(SUM(h.quantity * (s.current_price - h.avg_purchase_price)), 2) AS profit_loss
FROM holdings h
JOIN stocks s ON s.stock_id = h.stock_id
GROUP BY s.sector;
```

Unread notifications:

```sql
SELECT notification_id, title, message, created_at
FROM notifications
WHERE account_id = 1 AND is_read = FALSE
ORDER BY created_at DESC;
```

## Normalization Notes

The schema is structured around 3NF:

- User details are stored once in `users`.
- Account-specific settings are separated into `account_settings`.
- Stock details are stored once in `stocks`.
- Order requests and executed trades are separated into `orders` and `transactions`.
- Many-to-many watchlist membership is handled through `watchlist_items`.
- Repeated market prices are moved into `stock_price_history` instead of being duplicated in `stocks`.
