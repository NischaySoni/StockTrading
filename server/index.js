import cors from "cors";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import express from "express";
import jwt from "jsonwebtoken";
import mysql from "mysql2/promise";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { account, alerts, holdings, orders, priceHistory, stocks, watchlist } from "./demoData.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET || "dev-secret-change-me";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, "../dist");

app.use(cors());
app.use(express.json());

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "stock_trading_db",
};

const hasDbConfig = Boolean(dbConfig.host && dbConfig.user && dbConfig.database);
const marketChanges = new Map(stocks.map((stock) => [stock.ticker, stock.change || 0]));

async function query(sql, params = []) {
  if (!hasDbConfig) return null;
  const connection = await mysql.createConnection(dbConfig);
  try {
    const [rows] = await connection.execute(sql, params);
    return rows;
  } finally {
    await connection.end();
  }
}

async function transaction(work) {
  if (!hasDbConfig) return null;
  const connection = await mysql.createConnection(dbConfig);
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

async function queryOrDemo(sql, params = []) {
  try {
    return await query(sql, params);
  } catch {
    return null;
  }
}

function createToken(user) {
  return jwt.sign(
    { user_id: user.user_id, email: user.email, full_name: user.full_name },
    jwtSecret,
    { expiresIn: "7d" },
  );
}

function getAuthUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;

  try {
    return jwt.verify(token, jwtSecret);
  } catch {
    return null;
  }
}

async function resolveAccount(req) {
  const authUser = getAuthUser(req);
  if (authUser?.user_id) {
    const rows = await queryOrDemo(`
      SELECT
        a.account_id,
        u.full_name AS user_name,
        a.account_name,
        a.account_type,
        a.membership_tier,
        a.cash_balance,
        a.currency_code
      FROM accounts a
      JOIN users u ON u.user_id = a.user_id
      WHERE a.user_id = ?
      ORDER BY a.account_id
      LIMIT 1
    `, [authUser.user_id]);

    if (rows?.[0]) return rows[0];
  }

  const rows = await queryOrDemo(`
    SELECT
      a.account_id,
      u.full_name AS user_name,
      a.account_name,
      a.account_type,
      a.membership_tier,
      a.cash_balance,
      a.currency_code
    FROM accounts a
    JOIN users u ON u.user_id = a.user_id
    ORDER BY a.account_id
    LIMIT 1
  `);

  return rows?.[0] || account;
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeStock(stock) {
  const ticker = stock.ticker;
  return {
    ...stock,
    current_price: toNumber(stock.current_price),
    dividend_yield: toNumber(stock.dividend_yield),
    market_cap: stock.market_cap == null ? null : toNumber(stock.market_cap),
    change: toNumber(stock.change ?? marketChanges.get(ticker)),
  };
}

function normalizeHolding(item) {
  return {
    ...item,
    sector: item.sector || "Unclassified",
    quantity: toNumber(item.quantity),
    avg_purchase_price: toNumber(item.avg_purchase_price),
    current_price: toNumber(item.current_price),
    market_value: toNumber(item.market_value),
    cost_basis: toNumber(item.cost_basis),
    unrealized_profit_loss: toNumber(item.unrealized_profit_loss),
  };
}

function normalizeMoneyRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => {
      if (/(balance|value|loss|basis|price|amount|tax|fees)$/i.test(key)) {
        return [key, toNumber(value)];
      }
      return [key, value];
    }),
  );
}

app.get("/api/health", async (_req, res) => {
  let database = "demo";
  if (hasDbConfig) {
    try {
      await query("SELECT 1");
      database = "mysql";
    } catch {
      database = "unavailable";
    }
  }
  res.json({ ok: true, database });
});

app.post("/api/auth/signup", async (req, res) => {
  const { full_name, email, password, phone_number } = req.body;

  if (!full_name || !email || !password) {
    res.status(400).json({ message: "Name, email, and password are required" });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: "Password must be at least 6 characters" });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await transaction(async (connection) => {
      const [userResult] = await connection.execute(
        `INSERT INTO users (full_name, email, password_hash, phone_number, kyc_status)
         VALUES (?, ?, ?, ?, 'verified')`,
        [full_name, email.toLowerCase(), passwordHash, phone_number || null],
      );

      const userId = userResult.insertId;
      const [accountResult] = await connection.execute(
        `INSERT INTO accounts (user_id, account_name, account_type, membership_tier, cash_balance, currency_code)
         VALUES (?, ?, 'personal', 'basic', 100000.00, 'INR')`,
        [userId, `${full_name}'s Portfolio`],
      );

      await connection.execute(
        `INSERT INTO account_settings (account_id, preferred_notification_channel)
         VALUES (?, 'email')`,
        [accountResult.insertId],
      );

      return {
        user_id: userId,
        full_name,
        email: email.toLowerCase(),
        account_id: accountResult.insertId,
      };
    });

    if (!result) {
      res.status(503).json({ message: "Database is required for sign up" });
      return;
    }

    res.status(201).json({ user: result, token: createToken(result) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      res.status(409).json({ message: "An account with this email already exists" });
      return;
    }
    res.status(500).json({ message: "Unable to create account", detail: error.message });
  }
});

app.post("/api/auth/signin", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }

  try {
    const rows = await queryOrDemo(
      "SELECT user_id, full_name, email, password_hash FROM users WHERE email = ? AND is_active = TRUE LIMIT 1",
      [email.toLowerCase()],
    );

    const user = rows?.[0];
    if (!user) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      res.status(401).json({ message: "Invalid email or password" });
      return;
    }

    res.json({
      token: createToken(user),
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to sign in", detail: error.message });
  }
});

app.get("/api/auth/me", async (req, res) => {
  const authUser = getAuthUser(req);
  if (!authUser) {
    res.status(401).json({ message: "Not signed in" });
    return;
  }

  res.json({ user: authUser });
});

app.get("/api/dashboard", async (_req, res) => {
  try {
    const activeAccount = await resolveAccount(_req);
    const accountId = activeAccount.account_id || 1;

    const dbSummary = await queryOrDemo("SELECT * FROM v_account_summary WHERE account_id = ?", [accountId]);
    const dbPortfolio = await queryOrDemo(`
      SELECT
        vp.*,
        s.sector
      FROM v_account_portfolio vp
      JOIN stocks s ON s.stock_id = vp.stock_id
      WHERE vp.account_id = ?
    `, [accountId]);
    const dbHistory = await queryOrDemo(`
      SELECT
        DATE_FORMAT(snapshot_date, '%b %d') AS date,
        total_market_value + (
          SELECT cash_balance FROM accounts WHERE account_id = portfolio_snapshots.account_id
        ) AS value
      FROM portfolio_snapshots
      WHERE account_id = ?
      ORDER BY snapshot_date
    `, [accountId]);
    const dbOrders = await queryOrDemo(`
      SELECT
        o.order_id,
        s.ticker,
        o.order_side AS side,
        o.order_type AS type,
        o.quantity,
        o.status,
        DATE_FORMAT(o.created_at, '%Y-%m-%d %H:%i') AS created_at
      FROM orders o
      JOIN stocks s ON s.stock_id = o.stock_id
      WHERE o.account_id = ?
      ORDER BY o.created_at DESC
      LIMIT 8
    `, [accountId]);
    const dbAlerts = await queryOrDemo(`
      SELECT
        pa.alert_id,
        s.ticker,
        pa.condition_type,
        pa.threshold_value,
        pa.is_triggered
      FROM price_alerts pa
      JOIN stocks s ON s.stock_id = pa.stock_id
      WHERE pa.account_id = ?
      ORDER BY pa.created_at DESC
      LIMIT 8
    `, [accountId]);
    const dbWatchlist = await queryOrDemo(`
      SELECT
        s.ticker,
        s.company_name,
        s.current_price AS price,
        0 AS change
      FROM watchlists w
      JOIN watchlist_items wi ON wi.watchlist_id = w.watchlist_id
      JOIN stocks s ON s.stock_id = wi.stock_id
      WHERE w.account_id = ?
      ORDER BY wi.added_at DESC
      LIMIT 8
    `, [accountId]);

    const portfolio = (dbPortfolio?.length ? dbPortfolio : holdings.map((item) => ({
      ...item,
      market_value: item.quantity * item.current_price,
      cost_basis: item.quantity * item.avg_purchase_price,
      unrealized_profit_loss: item.quantity * (item.current_price - item.avg_purchase_price),
    }))).map(normalizeHolding);

    const investedValue = portfolio.reduce((sum, item) => sum + Number(item.market_value), 0);
    const profitLoss = portfolio.reduce((sum, item) => sum + Number(item.unrealized_profit_loss), 0);

    res.json({
      account: normalizeMoneyRow(activeAccount),
      summary: dbSummary?.[0] ? normalizeMoneyRow(dbSummary[0]) : {
        cash_balance: toNumber(activeAccount.cash_balance || account.cash_balance),
        invested_value: investedValue,
        total_account_value: toNumber(activeAccount.cash_balance || account.cash_balance) + investedValue,
      },
      holdings: portfolio,
      priceHistory: (dbHistory?.length ? dbHistory : priceHistory).map((point) => ({
        ...point,
        value: toNumber(point.value),
      })),
      orders: dbOrders?.length ? dbOrders : orders,
      alerts: dbAlerts?.length ? dbAlerts : alerts,
      watchlist: (dbWatchlist?.length ? dbWatchlist : watchlist).map((item) => ({
        ...item,
        price: toNumber(item.price),
        change: toNumber(item.change ?? marketChanges.get(item.ticker)),
      })),
      profitLoss,
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to load dashboard", detail: error.message });
  }
});

app.get("/api/stocks", async (_req, res) => {
  try {
    const rows = await queryOrDemo("SELECT * FROM stocks ORDER BY ticker");
    res.json((rows || stocks).map(normalizeStock));
  } catch (error) {
    res.status(500).json({ message: "Unable to load stocks", detail: error.message });
  }
});

app.get("/api/news", async (_req, res) => {
  try {
    const rows = await queryOrDemo(`
      SELECT
        sn.news_id,
        s.ticker,
        s.company_name,
        sn.headline,
        sn.summary,
        sn.source,
        sn.article_url,
        DATE_FORMAT(sn.published_at, '%Y-%m-%d %H:%i') AS published_at
      FROM stock_news sn
      JOIN stocks s ON s.stock_id = sn.stock_id
      ORDER BY sn.published_at DESC
      LIMIT 20
    `);

    res.json(rows || []);
  } catch (error) {
    res.status(500).json({ message: "Unable to load news", detail: error.message });
  }
});

app.get("/api/fees", async (_req, res) => {
  try {
    const rows = await queryOrDemo(`
      SELECT
        fee_structure_id,
        membership_tier,
        fee_type,
        fee_value,
        min_transaction_volume,
        effective_from,
        effective_to
      FROM fee_structures
      ORDER BY membership_tier, min_transaction_volume, effective_from DESC
    `);

    res.json((rows || []).map(normalizeMoneyRow));
  } catch (error) {
    res.status(500).json({ message: "Unable to load fee structures", detail: error.message });
  }
});

app.get("/api/notifications", async (req, res) => {
  try {
    const activeAccount = await resolveAccount(req);
    const rows = await queryOrDemo(`
      SELECT
        notification_id,
        notification_type,
        title,
        message,
        is_read,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
      FROM notifications
      WHERE account_id = ?
      ORDER BY created_at DESC
      LIMIT 20
    `, [activeAccount.account_id || 1]);

    res.json(rows || []);
  } catch (error) {
    res.status(500).json({ message: "Unable to load notifications", detail: error.message });
  }
});

app.post("/api/market/tick", async (_req, res) => {
  try {
    const dbStocks = await queryOrDemo("SELECT stock_id, ticker, current_price FROM stocks WHERE is_active = TRUE");
    const sourceStocks = dbStocks?.length ? dbStocks.map(normalizeStock) : stocks;

    const ticks = sourceStocks.map((stock) => {
      const currentPrice = toNumber(stock.current_price);
      const change = Number((Math.random() * 2.4 - 1.2).toFixed(2));
      const nextPrice = Math.max(1, Number((currentPrice * (1 + change / 100)).toFixed(4)));
      const high = Math.max(currentPrice, nextPrice);
      const low = Math.min(currentPrice, nextPrice);

      marketChanges.set(stock.ticker, change);

      return {
        stock_id: stock.stock_id,
        ticker: stock.ticker,
        previous_price: currentPrice,
        current_price: nextPrice,
        change,
        high,
        low,
      };
    });

    if (dbStocks?.length) {
      await transaction(async (connection) => {
        for (const tick of ticks) {
          await connection.execute(
            "UPDATE stocks SET current_price = ? WHERE stock_id = ?",
            [tick.current_price, tick.stock_id],
          );
          await connection.execute(
            `INSERT INTO stock_price_history
             (stock_id, open_price, high_price, low_price, close_price, volume, recorded_at)
             VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [
              tick.stock_id,
              tick.previous_price,
              tick.high,
              tick.low,
              tick.current_price,
              Math.floor(Math.random() * 9000000) + 250000,
            ],
          );
        }
      });
    } else {
      for (const tick of ticks) {
        const demoStock = stocks.find((stock) => stock.stock_id === tick.stock_id);
        if (demoStock) {
          demoStock.current_price = tick.current_price;
          demoStock.change = tick.change;
        }
      }
    }

    res.json({ updated_at: new Date().toISOString(), ticks });
  } catch (error) {
    res.status(500).json({ message: "Unable to update market prices", detail: error.message });
  }
});

app.post("/api/orders", async (req, res) => {
  const { stock_id, order_side, order_type, quantity, limit_price } = req.body;

  if (!stock_id || !order_side || !order_type || !quantity) {
    res.status(400).json({ message: "stock_id, order_side, order_type, and quantity are required" });
    return;
  }

  try {
    if (hasDbConfig) {
      const activeAccount = await resolveAccount(req);
      const accountId = activeAccount.account_id || 1;

      const result = await transaction(async (connection) => {
        const [orderResult] = await connection.execute(
          "INSERT INTO orders (account_id, stock_id, order_side, order_type, quantity, limit_price) VALUES (?, ?, ?, ?, ?, ?)",
          [accountId, stock_id, order_side, order_type, Number(quantity), limit_price || null],
        );

        const orderId = orderResult.insertId;
        if (order_type !== "market") {
          return { order_id: orderId, status: "pending" };
        }

        const [[stock]] = await connection.execute(
          "SELECT current_price FROM stocks WHERE stock_id = ?",
          [stock_id],
        );

        if (!stock) {
          throw new Error("Selected stock was not found");
        }

        const executedPrice = toNumber(stock.current_price);
        const executedQuantity = Number(quantity);
        const tradeValue = executedPrice * executedQuantity;
        const feeAmount = Number((Math.max(10, tradeValue * 0.0005)).toFixed(2));
        const taxAmount = Number((tradeValue * 0.0002).toFixed(2));

        if (order_side === "buy") {
          const totalCost = tradeValue + feeAmount + taxAmount;
          const [[cashRow]] = await connection.execute(
            "SELECT cash_balance FROM accounts WHERE account_id = ? FOR UPDATE",
            [accountId],
          );

          if (toNumber(cashRow?.cash_balance) < totalCost) {
            await connection.execute(
              "UPDATE orders SET status = 'rejected', rejection_reason = ? WHERE order_id = ?",
              ["Insufficient cash balance", orderId],
            );
            return { order_id: orderId, status: "rejected", message: "Insufficient cash balance" };
          }

          await connection.execute(
            `INSERT INTO holdings (account_id, stock_id, quantity, avg_purchase_price)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               avg_purchase_price = ((quantity * avg_purchase_price) + (? * ?)) / (quantity + ?),
               quantity = quantity + ?`,
            [
              accountId,
              stock_id,
              executedQuantity,
              executedPrice,
              executedPrice,
              executedQuantity,
              executedQuantity,
              executedQuantity,
            ],
          );

          await connection.execute(
            "UPDATE accounts SET cash_balance = cash_balance - ? WHERE account_id = ?",
            [totalCost, accountId],
          );
        } else {
          const [[holding]] = await connection.execute(
            "SELECT quantity FROM holdings WHERE account_id = ? AND stock_id = ? FOR UPDATE",
            [accountId, stock_id],
          );

          if (!holding || Number(holding.quantity) < executedQuantity) {
            await connection.execute(
              "UPDATE orders SET status = 'rejected', rejection_reason = ? WHERE order_id = ?",
              ["Insufficient holdings", orderId],
            );
            return { order_id: orderId, status: "rejected", message: "Insufficient holdings" };
          }

          await connection.execute(
            "UPDATE holdings SET quantity = quantity - ? WHERE account_id = ? AND stock_id = ?",
            [executedQuantity, accountId, stock_id],
          );

          await connection.execute(
            "UPDATE accounts SET cash_balance = cash_balance + ? WHERE account_id = ?",
            [tradeValue - feeAmount - taxAmount, accountId],
          );
        }

        await connection.execute(
          "INSERT INTO transactions (order_id, executed_price, quantity_executed, fee_amount, tax_amount) VALUES (?, ?, ?, ?, ?)",
          [orderId, executedPrice, executedQuantity, feeAmount, taxAmount],
        );

        await connection.execute(
          "UPDATE orders SET status = 'filled' WHERE order_id = ?",
          [orderId],
        );

        await connection.execute(
          "INSERT INTO notifications (account_id, notification_type, title, message) VALUES (?, 'trade', 'Trade executed', ?)",
          [
            accountId,
            `Executed ${order_side} market order for ${executedQuantity} share(s).`,
          ],
        );

        return {
          order_id: orderId,
          status: "filled",
          executed_price: executedPrice,
          fee_amount: feeAmount,
          tax_amount: taxAmount,
        };
      });

      if (result?.order_id) {
        res.status(201).json(result);
        return;
      }
    }

    res.status(201).json({
      order_id: Math.floor(Math.random() * 9000) + 1000,
      status: "pending",
      mode: "demo",
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to create order", detail: error.message });
  }
});

app.use(express.static(distPath));

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(port, () => {
  console.log(`API server running at http://127.0.0.1:${port}`);
});
