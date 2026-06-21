-- ============================================================
-- Optional advanced routines for MySQL CLI / MySQL Workbench
-- ============================================================
-- Do not run this file in SQLTools if it rejects DELIMITER.
-- Run schema.sql and sample_data.sql first.
-- ============================================================

USE stock_trading_db;

DROP TRIGGER IF EXISTS trg_transactions_after_insert;
DROP PROCEDURE IF EXISTS create_portfolio_snapshot;

DELIMITER $$

CREATE TRIGGER trg_transactions_after_insert
AFTER INSERT ON transactions
FOR EACH ROW
BEGIN
    DECLARE v_account_id INT;
    DECLARE v_stock_id INT;
    DECLARE v_side VARCHAR(4);
    DECLARE v_trade_value DECIMAL(15,4);

    SELECT account_id, stock_id, order_side
    INTO v_account_id, v_stock_id, v_side
    FROM orders
    WHERE order_id = NEW.order_id;

    SET v_trade_value = NEW.executed_price * NEW.quantity_executed;

    IF v_side = 'buy' THEN
        INSERT INTO holdings (account_id, stock_id, quantity, avg_purchase_price)
        VALUES (v_account_id, v_stock_id, NEW.quantity_executed, NEW.executed_price)
        ON DUPLICATE KEY UPDATE
            avg_purchase_price = (
                ((quantity * avg_purchase_price) + v_trade_value)
                / (quantity + NEW.quantity_executed)
            ),
            quantity = quantity + NEW.quantity_executed;

        UPDATE accounts
        SET cash_balance = cash_balance - v_trade_value - NEW.fee_amount - NEW.tax_amount
        WHERE account_id = v_account_id;
    ELSE
        UPDATE holdings
        SET quantity = quantity - NEW.quantity_executed
        WHERE account_id = v_account_id
          AND stock_id = v_stock_id
          AND quantity >= NEW.quantity_executed;

        IF ROW_COUNT() = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Insufficient holdings for sell transaction';
        END IF;

        UPDATE accounts
        SET cash_balance = cash_balance + v_trade_value - NEW.fee_amount - NEW.tax_amount
        WHERE account_id = v_account_id;
    END IF;

    UPDATE orders
    SET status = CASE
            WHEN (
                SELECT SUM(quantity_executed)
                FROM transactions
                WHERE order_id = NEW.order_id
            ) >= quantity THEN 'filled'
            ELSE 'partially_filled'
        END
    WHERE order_id = NEW.order_id;

    INSERT INTO notifications (account_id, notification_type, title, message)
    VALUES (
        v_account_id,
        'trade',
        'Trade executed',
        CONCAT('Executed ', v_side, ' order for ', NEW.quantity_executed, ' share(s).')
    );
END$$

CREATE PROCEDURE create_portfolio_snapshot(IN p_account_id INT, IN p_snapshot_date DATE)
BEGIN
    INSERT INTO portfolio_snapshots (
        account_id,
        total_market_value,
        total_cost_basis,
        profit_loss,
        snapshot_date
    )
    SELECT
        p_account_id,
        IFNULL(SUM(h.quantity * s.current_price), 0.00) AS total_market_value,
        IFNULL(SUM(h.quantity * h.avg_purchase_price), 0.00) AS total_cost_basis,
        IFNULL(SUM(h.quantity * (s.current_price - h.avg_purchase_price)), 0.00) AS profit_loss,
        p_snapshot_date
    FROM holdings h
    JOIN stocks s ON s.stock_id = h.stock_id
    WHERE h.account_id = p_account_id
    ON DUPLICATE KEY UPDATE
        total_market_value = VALUES(total_market_value),
        total_cost_basis = VALUES(total_cost_basis),
        profit_loss = VALUES(profit_loss);
END$$

DELIMITER ;

