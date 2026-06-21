# Data Dictionary

## `users`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `user_id` | `INT` | Primary key, auto increment | Unique user identifier. |
| `full_name` | `VARCHAR(100)` | Not null | User's full name. |
| `email` | `VARCHAR(150)` | Not null, unique | Login email address. |
| `password_hash` | `VARCHAR(255)` | Not null | Hashed password value. |
| `phone_number` | `VARCHAR(20)` | Nullable | Contact phone number. |
| `date_of_birth` | `DATE` | Nullable | User date of birth. |
| `kyc_status` | `ENUM('pending','verified','rejected')` | Default `pending` | Identity verification status. |
| `two_factor_enabled` | `BOOLEAN` | Default `FALSE` | Whether 2FA is enabled. |
| `is_active` | `BOOLEAN` | Default `TRUE` | Whether account login is active. |
| `created_at` | `TIMESTAMP` | Default current timestamp | Record creation time. |
| `updated_at` | `TIMESTAMP` | Auto updates | Last record update time. |

## `accounts`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `account_id` | `INT` | Primary key, auto increment | Unique trading account identifier. |
| `user_id` | `INT` | Foreign key to `users.user_id` | Owner of the account. |
| `account_name` | `VARCHAR(100)` | Not null | Display name for the account. |
| `account_type` | `ENUM('personal','family','business')` | Default `personal` | Type of account. |
| `membership_tier` | `ENUM('basic','premium')` | Default `basic` | Fee and service tier. |
| `cash_balance` | `DECIMAL(15,2)` | Default `0.00`, check `>= 0` | Available cash. |
| `currency_code` | `CHAR(3)` | Default `USD` | Account currency. |
| `opened_at` | `TIMESTAMP` | Default current timestamp | Account opening time. |
| `closed_at` | `TIMESTAMP` | Nullable | Account closure time. |

## `account_settings`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `setting_id` | `INT` | Primary key, auto increment | Unique settings row identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id`, unique | Account connected to these settings. |
| `preferred_notification_channel` | `ENUM('email','sms','push','in_app')` | Default `email` | Preferred message channel. |
| `price_alert_enabled` | `BOOLEAN` | Default `TRUE` | Whether price alerts are enabled. |
| `trade_confirmation_enabled` | `BOOLEAN` | Default `TRUE` | Whether trade confirmations are enabled. |
| `monthly_statement_enabled` | `BOOLEAN` | Default `TRUE` | Whether monthly statements are enabled. |
| `updated_at` | `TIMESTAMP` | Auto updates | Last settings update time. |

## `stocks`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `stock_id` | `INT` | Primary key, auto increment | Unique stock identifier. |
| `ticker` | `VARCHAR(10)` | Not null, unique | Stock ticker symbol. |
| `company_name` | `VARCHAR(150)` | Not null | Company name. |
| `sector` | `VARCHAR(80)` | Nullable | Business sector. |
| `exchange` | `VARCHAR(50)` | Nullable | Exchange name. |
| `current_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Latest stock price. |
| `dividend_yield` | `DECIMAL(5,2)` | Default `0.00`, check `>= 0` | Dividend yield percentage. |
| `market_cap` | `DECIMAL(20,2)` | Nullable | Market capitalization. |
| `is_active` | `BOOLEAN` | Default `TRUE` | Whether the stock is tradable. |
| `last_updated` | `TIMESTAMP` | Auto updates | Last price/update timestamp. |

## `stock_price_history`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `history_id` | `BIGINT` | Primary key, auto increment | Unique historical price identifier. |
| `stock_id` | `INT` | Foreign key to `stocks.stock_id` | Related stock. |
| `open_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Opening price. |
| `high_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Highest price. |
| `low_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Lowest price. |
| `close_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Closing price. |
| `volume` | `BIGINT` | Default `0`, check `>= 0` | Traded volume. |
| `recorded_at` | `TIMESTAMP` | Default current timestamp | Historical record timestamp. |

## `stock_news`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `news_id` | `BIGINT` | Primary key, auto increment | Unique news identifier. |
| `stock_id` | `INT` | Foreign key to `stocks.stock_id` | Related stock. |
| `headline` | `VARCHAR(255)` | Not null | News headline. |
| `summary` | `TEXT` | Nullable | News summary. |
| `source` | `VARCHAR(100)` | Nullable | Publisher/source name. |
| `article_url` | `VARCHAR(500)` | Nullable | Article link. |
| `published_at` | `TIMESTAMP` | Default current timestamp | Publication time. |

## `orders`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `order_id` | `BIGINT` | Primary key, auto increment | Unique order identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Account placing the order. |
| `stock_id` | `INT` | Foreign key to `stocks.stock_id` | Ordered stock. |
| `order_side` | `ENUM('buy','sell')` | Not null | Buy or sell direction. |
| `order_type` | `ENUM('market','limit','stop')` | Not null | Type of trade order. |
| `quantity` | `INT` | Not null, check `> 0` | Requested share quantity. |
| `limit_price` | `DECIMAL(12,4)` | Nullable, check `>= 0` | Limit price for limit orders. |
| `stop_price` | `DECIMAL(12,4)` | Nullable, check `>= 0` | Stop price for stop orders. |
| `status` | `ENUM('pending','partially_filled','filled','cancelled','rejected')` | Default `pending` | Order lifecycle status. |
| `rejection_reason` | `VARCHAR(255)` | Nullable | Reason if order is rejected. |
| `created_at` | `TIMESTAMP` | Default current timestamp | Order creation time. |
| `updated_at` | `TIMESTAMP` | Auto updates | Last order update time. |

## `transactions`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `transaction_id` | `BIGINT` | Primary key, auto increment | Unique transaction identifier. |
| `order_id` | `BIGINT` | Foreign key to `orders.order_id` | Related order. |
| `executed_price` | `DECIMAL(12,4)` | Not null, check `>= 0` | Actual execution price. |
| `quantity_executed` | `INT` | Not null, check `> 0` | Executed quantity. |
| `fee_amount` | `DECIMAL(10,2)` | Default `0.00`, check `>= 0` | Brokerage/platform fee. |
| `tax_amount` | `DECIMAL(10,2)` | Default `0.00`, check `>= 0` | Tax amount. |
| `executed_at` | `TIMESTAMP` | Default current timestamp | Transaction execution time. |

## `holdings`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `holding_id` | `BIGINT` | Primary key, auto increment | Unique holding identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Account owning the stock. |
| `stock_id` | `INT` | Foreign key to `stocks.stock_id` | Held stock. |
| `quantity` | `INT` | Default `0`, check `>= 0` | Shares currently held. |
| `avg_purchase_price` | `DECIMAL(12,4)` | Default `0.0000`, check `>= 0` | Weighted average purchase price. |
| `updated_at` | `TIMESTAMP` | Auto updates | Last holding update time. |

## `portfolio_snapshots`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `snapshot_id` | `BIGINT` | Primary key, auto increment | Unique snapshot identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Related account. |
| `total_market_value` | `DECIMAL(15,2)` | Not null | Total market value of holdings. |
| `total_cost_basis` | `DECIMAL(15,2)` | Not null | Total purchase cost basis. |
| `profit_loss` | `DECIMAL(15,2)` | Not null | Unrealized profit or loss. |
| `snapshot_date` | `DATE` | Unique with `account_id` | Date of snapshot. |

## `watchlists`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `watchlist_id` | `INT` | Primary key, auto increment | Unique watchlist identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Account that owns the watchlist. |
| `name` | `VARCHAR(100)` | Default `My Watchlist` | Watchlist name. |
| `created_at` | `TIMESTAMP` | Default current timestamp | Watchlist creation time. |

## `watchlist_items`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `watchlist_id` | `INT` | Composite primary key, foreign key | Related watchlist. |
| `stock_id` | `INT` | Composite primary key, foreign key | Related stock. |
| `notes` | `VARCHAR(255)` | Nullable | Optional note about the stock. |
| `added_at` | `TIMESTAMP` | Default current timestamp | Time stock was added. |

## `price_alerts`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `alert_id` | `INT` | Primary key, auto increment | Unique alert identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Account that owns the alert. |
| `stock_id` | `INT` | Foreign key to `stocks.stock_id` | Stock being watched. |
| `condition_type` | `ENUM('price_above','price_below','percent_change')` | Not null | Trigger condition. |
| `threshold_value` | `DECIMAL(12,4)` | Not null, check `>= 0` | Alert threshold. |
| `is_triggered` | `BOOLEAN` | Default `FALSE` | Whether alert has fired. |
| `created_at` | `TIMESTAMP` | Default current timestamp | Alert creation time. |
| `triggered_at` | `TIMESTAMP` | Nullable | Alert trigger time. |

## `fee_structures`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `fee_structure_id` | `INT` | Primary key, auto increment | Unique fee rule identifier. |
| `membership_tier` | `ENUM('basic','premium')` | Not null | Tier the fee applies to. |
| `fee_type` | `ENUM('flat','percentage')` | Not null | Flat fee or percentage fee. |
| `fee_value` | `DECIMAL(10,4)` | Not null, check `>= 0` | Fee amount or percentage. |
| `min_transaction_volume` | `DECIMAL(15,2)` | Default `0.00`, check `>= 0` | Minimum trade value for rule. |
| `effective_from` | `DATE` | Not null | Rule start date. |
| `effective_to` | `DATE` | Nullable | Rule end date. |

## `invoices`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `invoice_id` | `BIGINT` | Primary key, auto increment | Unique invoice identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Billed account. |
| `period_start` | `DATE` | Unique with account and period end | Billing period start. |
| `period_end` | `DATE` | Check `>= period_start` | Billing period end. |
| `total_fees` | `DECIMAL(12,2)` | Default `0.00` | Total fees charged. |
| `total_taxes` | `DECIMAL(12,2)` | Default `0.00` | Total taxes charged. |
| `total_trades` | `INT` | Default `0` | Count of trades in period. |
| `generated_at` | `TIMESTAMP` | Default current timestamp | Invoice generation time. |

## `notifications`

| Attribute | Datatype | Key/Constraint | Description |
| --- | --- | --- | --- |
| `notification_id` | `BIGINT` | Primary key, auto increment | Unique notification identifier. |
| `account_id` | `INT` | Foreign key to `accounts.account_id` | Recipient account. |
| `notification_type` | `ENUM('trade','market_alert','portfolio_update','billing','system')` | Not null | Notification category. |
| `title` | `VARCHAR(150)` | Nullable | Notification title. |
| `message` | `TEXT` | Not null | Notification body. |
| `is_read` | `BOOLEAN` | Default `FALSE` | Read/unread status. |
| `created_at` | `TIMESTAMP` | Default current timestamp | Notification creation time. |

