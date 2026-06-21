import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  LineChart,
  ListOrdered,
  Newspaper,
  Plus,
  Radio,
  ReceiptText,
  Search,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const apiUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000/api";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("en-IN");

const pageTitles = {
  dashboard: "Dashboard",
  trade: "Place trade",
  portfolio: "Portfolio",
  market: "Market watch",
  alerts: "Price alerts",
  news: "Market news",
  fees: "Fee structures",
  orders: "Orders",
  notifications: "Notifications",
};

function formatPercent(value) {
  const parsed = Number(value);
  const safeValue = Number.isFinite(parsed) ? parsed : 0;
  return `${safeValue > 0 ? "+" : ""}${safeValue.toFixed(2)}%`;
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("stockdesk_token") || "");
  const [authMode, setAuthMode] = useState("signin");
  const [authForm, setAuthForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone_number: "",
  });
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [news, setNews] = useState([]);
  const [fees, setFees] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedStockId, setSelectedStockId] = useState("");
  const [activePage, setActivePage] = useState("dashboard");
  const [orderSide, setOrderSide] = useState("buy");
  const [orderType, setOrderType] = useState("market");
  const [quantity, setQuantity] = useState(1);
  const [limitPrice, setLimitPrice] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [lastTickAt, setLastTickAt] = useState("");

  useEffect(() => {
    if (!token) return undefined;

    async function load({ tick = false } = {}) {
      if (tick) {
        const tickResponse = await fetch(`${apiUrl}/market/tick`, { method: "POST" });
        const tickData = await tickResponse.json();
        if (tickResponse.ok) {
          setLastTickAt(new Date(tickData.updated_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }));
        }
      }

      const [dashboardResponse, stocksResponse] = await Promise.all([
        fetch(`${apiUrl}/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${apiUrl}/stocks`),
      ]);
      const [newsResponse, feesResponse, notificationsResponse] = await Promise.all([
        fetch(`${apiUrl}/news`),
        fetch(`${apiUrl}/fees`),
        fetch(`${apiUrl}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const dashboardData = await dashboardResponse.json();
      const stocksData = await stocksResponse.json();
      const newsData = await newsResponse.json();
      const feesData = await feesResponse.json();
      const notificationsData = await notificationsResponse.json();
      const safeStocks = Array.isArray(stocksData) ? stocksData : [];
      setDashboard({
        ...dashboardData,
        holdings: Array.isArray(dashboardData.holdings) ? dashboardData.holdings : [],
        priceHistory: Array.isArray(dashboardData.priceHistory) ? dashboardData.priceHistory : [],
        orders: Array.isArray(dashboardData.orders) ? dashboardData.orders : [],
        alerts: Array.isArray(dashboardData.alerts) ? dashboardData.alerts : [],
        watchlist: Array.isArray(dashboardData.watchlist) ? dashboardData.watchlist : [],
      });
      setStocks(safeStocks);
      setNews(Array.isArray(newsData) ? newsData : []);
      setFees(Array.isArray(feesData) ? feesData : []);
      setNotifications(Array.isArray(notificationsData) ? notificationsData : []);
      setSelectedStockId((current) => current || String(safeStocks[0]?.stock_id || ""));
    }

    load().catch(() => {
      setNotice("The API is not reachable yet. Start it with npm run dev.");
    });

    const intervalId = window.setInterval(() => {
      load({ tick: true }).catch(() => {
        setNotice("Live market updates paused. Check the API server.");
      });
    }, 4500);

    return () => window.clearInterval(intervalId);
  }, [token]);

  const selectedStock = useMemo(
    () => stocks.find((stock) => String(stock.stock_id) === selectedStockId),
    [selectedStockId, stocks],
  );

  const sectorData = useMemo(() => {
    if (!dashboard) return [];
    const totals = dashboard.holdings.reduce((map, item) => {
      map[item.sector] = (map[item.sector] || 0) + Number(item.market_value);
      return map;
    }, {});
    return Object.entries(totals).map(([name, value]) => ({ name, value }));
  }, [dashboard]);

  const filteredStocks = stocks.filter((stock) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return `${stock.ticker} ${stock.company_name} ${stock.sector}`.toLowerCase().includes(term);
  });

  async function submitOrder(event) {
    event.preventDefault();
    setNotice("");

    const response = await fetch(`${apiUrl}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        stock_id: Number(selectedStockId),
        order_side: orderSide,
        order_type: orderType,
        quantity: Number(quantity),
        limit_price: limitPrice ? Number(limitPrice) : null,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setNotice(data.message || "Order could not be created.");
      return;
    }

    if (data.status === "filled") {
      setNotice(`Order #${data.order_id} filled at ${currency.format(data.executed_price)}.`);
      return;
    }

    if (data.status === "rejected") {
      setNotice(data.message || `Order #${data.order_id} was rejected.`);
      return;
    }

    setNotice(`Order #${data.order_id} created with ${data.status} status.`);
  }

  async function submitAuth(event) {
    event.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "signin" ? "signin" : "signup";
    const payload = authMode === "signin"
      ? { email: authForm.email, password: authForm.password }
      : authForm;

    try {
      const response = await fetch(`${apiUrl}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.message || "Authentication failed");
        return;
      }

      localStorage.setItem("stockdesk_token", data.token);
      setToken(data.token);
      setDashboard(null);
    } catch {
      setAuthError("Could not reach the API server");
    } finally {
      setAuthLoading(false);
    }
  }

  function signOut() {
    localStorage.removeItem("stockdesk_token");
    setToken("");
    setDashboard(null);
    setStocks([]);
    setNews([]);
    setFees([]);
    setNotifications([]);
    setNotice("");
    setLastTickAt("");
    setActivePage("dashboard");
  }

  if (!token) {
    return (
      <main className="auth-screen">
        <section className="auth-panel">
          <div className="auth-brand">
            <div className="brand-mark">
              <LineChart size={22} />
            </div>
            <div>
              <strong>Stock Desk</strong>
              <span>Secure trading workspace</span>
            </div>
          </div>

          <div className="auth-copy">
            <p>{authMode === "signin" ? "Welcome back" : "Create account"}</p>
            <h1>{authMode === "signin" ? "Sign in to your portfolio" : "Start your trading account"}</h1>
          </div>

          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === "signup" && (
              <>
                <label>
                  Full name
                  <input
                    value={authForm.full_name}
                    onChange={(event) => setAuthForm({ ...authForm, full_name: event.target.value })}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Phone number
                  <input
                    value={authForm.phone_number}
                    onChange={(event) => setAuthForm({ ...authForm, phone_number: event.target.value })}
                    placeholder="+91..."
                  />
                </label>
              </>
            )}

            <label>
              Email
              <input
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                placeholder="Minimum 6 characters"
              />
            </label>

            <button className="primary-button" disabled={authLoading} type="submit">
              <ShieldCheck size={18} />
              {authLoading ? "Please wait..." : authMode === "signin" ? "Sign in" : "Create account"}
            </button>
            {authError && <p className="notice error-notice">{authError}</p>}
          </form>

          <button
            className="link-button"
            type="button"
            onClick={() => {
              setAuthError("");
              setAuthMode(authMode === "signin" ? "signup" : "signin");
            }}
          >
            {authMode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </section>
      </main>
    );
  }

  if (!dashboard) {
    return (
      <main className="loading-screen">
        <Activity size={28} />
        <span>Loading trading workspace...</span>
      </main>
    );
  }

  const totalValue = Number(dashboard.summary.total_account_value);
  const investedValue = Number(dashboard.summary.invested_value);
  const cashBalance = Number(dashboard.summary.cash_balance);
  const profitLoss = Number(dashboard.profitLoss);
  const pieColors = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed"];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <LineChart size={22} />
          </div>
          <div>
            <strong>Stock Desk</strong>
            <span>DBMS trading suite</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary navigation">
          <button className={activePage === "dashboard" ? "active" : ""} type="button" onClick={() => setActivePage("dashboard")}><BriefcaseBusiness size={18} />Dashboard</button>
          <button className={activePage === "trade" ? "active" : ""} type="button" onClick={() => setActivePage("trade")}><Send size={18} />Trade</button>
          <button className={activePage === "portfolio" ? "active" : ""} type="button" onClick={() => setActivePage("portfolio")}><Wallet size={18} />Portfolio</button>
          <button className={activePage === "market" ? "active" : ""} type="button" onClick={() => setActivePage("market")}><Radio size={18} />Market</button>
          <button className={activePage === "alerts" ? "active" : ""} type="button" onClick={() => setActivePage("alerts")}><Bell size={18} />Alerts</button>
          <button className={activePage === "news" ? "active" : ""} type="button" onClick={() => setActivePage("news")}><Newspaper size={18} />News</button>
          <button className={activePage === "fees" ? "active" : ""} type="button" onClick={() => setActivePage("fees")}><ReceiptText size={18} />Fees</button>
          <button className={activePage === "orders" ? "active" : ""} type="button" onClick={() => setActivePage("orders")}><ListOrdered size={18} />Orders</button>
          <button className={activePage === "notifications" ? "active" : ""} type="button" onClick={() => setActivePage("notifications")}><Bell size={18} />Notifications</button>
        </nav>

        <div className="account-tile">
          <ShieldCheck size={20} />
          <div>
            <span>{dashboard.account.user_name}</span>
            <strong>{dashboard.account.membership_tier} account</strong>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p>{dashboard.account.account_name}</p>
            <h1>{pageTitles[activePage]}</h1>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search ticker, company, sector"
              />
            </label>
            <button className="secondary-button" type="button" onClick={signOut}>Sign out</button>
          </div>
        </header>

        {activePage === "dashboard" && (
          <>
            <section className="metrics-grid">
              <Metric icon={<Wallet />} label="Total value" value={currency.format(totalValue)} delta="+2.14%" positive />
              <Metric icon={<BriefcaseBusiness />} label="Invested" value={currency.format(investedValue)} delta={`${dashboard.holdings.length} holdings`} />
              <Metric icon={<Activity />} label="Profit/Loss" value={currency.format(profitLoss)} delta={profitLoss >= 0 ? "unrealized gain" : "unrealized loss"} positive={profitLoss >= 0} />
              <Metric icon={<Radio />} label="Live market" value={lastTickAt || "Starting"} delta="updates every 4.5s" positive />
            </section>
            <section className="content-grid">
              <PerformancePanel totalValue={totalValue} history={dashboard.priceHistory} />
              <MarketPanel stocks={filteredStocks.slice(0, 6)} setSelectedStockId={setSelectedStockId} compact />
            </section>
            <section className="lower-grid two-column">
              <OrdersPanel orders={dashboard.orders.slice(0, 4)} />
              <AlertsPanel alerts={dashboard.alerts.slice(0, 4)} />
            </section>
          </>
        )}

        {activePage === "trade" && (
          <section className="content-grid">
            <TradePanel
              limitPrice={limitPrice}
              notice={notice}
              orderSide={orderSide}
              orderType={orderType}
              quantity={quantity}
              selectedStock={selectedStock}
              selectedStockId={selectedStockId}
              setLimitPrice={setLimitPrice}
              setOrderSide={setOrderSide}
              setOrderType={setOrderType}
              setQuantity={setQuantity}
              setSelectedStockId={setSelectedStockId}
              stocks={stocks}
              submitOrder={submitOrder}
            />
            <MarketPanel stocks={filteredStocks} setSelectedStockId={setSelectedStockId} />
          </section>
        )}

        {activePage === "portfolio" && (
          <>
            <section className="metrics-grid">
              <Metric icon={<Wallet />} label="Total value" value={currency.format(totalValue)} delta="portfolio" positive />
              <Metric icon={<BriefcaseBusiness />} label="Invested" value={currency.format(investedValue)} delta={`${dashboard.holdings.length} holdings`} />
              <Metric icon={<Activity />} label="Profit/Loss" value={currency.format(profitLoss)} delta={profitLoss >= 0 ? "unrealized gain" : "unrealized loss"} positive={profitLoss >= 0} />
              <Metric icon={<ShieldCheck />} label="Cash balance" value={currency.format(cashBalance)} delta="available" />
            </section>
            <section className="content-grid">
              <PerformancePanel totalValue={totalValue} history={dashboard.priceHistory} />
              <AllocationPanel sectorData={sectorData} pieColors={pieColors} />
            </section>
            <HoldingsPanel holdings={dashboard.holdings} />
          </>
        )}

        {activePage === "market" && <MarketPanel stocks={filteredStocks} setSelectedStockId={setSelectedStockId} wide />}
        {activePage === "alerts" && <AlertsPanel alerts={dashboard.alerts} wide />}
        {activePage === "news" && <NewsPanel news={news} />}
        {activePage === "fees" && <FeesPanel fees={fees} />}
        {activePage === "orders" && <OrdersPanel orders={dashboard.orders} wide />}
        {activePage === "notifications" && <NotificationsPanel notifications={notifications} />}
      </section>
    </main>
  );
}

function Metric({ icon, label, value, delta, positive = false }) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      <em className={positive ? "positive-text" : ""}>{delta}</em>
    </article>
  );
}

function PerformancePanel({ history, totalValue }) {
  return (
    <section className="panel chart-panel">
      <div className="panel-header">
        <div>
          <p>Portfolio performance</p>
          <h2>{currency.format(totalValue)}</h2>
        </div>
        <span className="status-chip"><CheckCircle2 size={16} />Live summary</span>
      </div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="valueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.26} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="date" axisLine={false} tickLine={false} />
            <YAxis hide domain={["dataMin - 4000", "dataMax + 4000"]} />
            <Tooltip formatter={(value) => currency.format(value)} />
            <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={3} fill="url(#valueFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function TradePanel({
  limitPrice,
  notice,
  orderSide,
  orderType,
  quantity,
  selectedStock,
  selectedStockId,
  setLimitPrice,
  setOrderSide,
  setOrderType,
  setQuantity,
  setSelectedStockId,
  stocks,
  submitOrder,
}) {
  return (
    <section className="panel trade-panel">
      <div className="panel-header compact">
        <div>
          <p>Trading ticket</p>
          <h2>Place order</h2>
        </div>
      </div>
      <form className="trade-form" onSubmit={submitOrder}>
        <div className="segmented" role="group" aria-label="Order side">
          <button type="button" className={orderSide === "buy" ? "selected" : ""} onClick={() => setOrderSide("buy")}>Buy</button>
          <button type="button" className={orderSide === "sell" ? "selected" : ""} onClick={() => setOrderSide("sell")}>Sell</button>
        </div>

        <label>
          Stock
          <select value={selectedStockId} onChange={(event) => setSelectedStockId(event.target.value)}>
            {stocks.map((stock) => (
              <option key={stock.stock_id} value={stock.stock_id}>{stock.ticker} - {stock.company_name}</option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>
            Type
            <select value={orderType} onChange={(event) => setOrderType(event.target.value)}>
              <option value="market">Market</option>
              <option value="limit">Limit</option>
              <option value="stop">Stop</option>
            </select>
          </label>
          <label>
            Quantity
            <input min="1" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </label>
        </div>

        <label>
          Limit price
          <input
            disabled={orderType === "market"}
            type="number"
            min="0"
            step="0.01"
            value={limitPrice}
            onChange={(event) => setLimitPrice(event.target.value)}
            placeholder={selectedStock ? String(selectedStock.current_price) : "0.00"}
          />
        </label>

        <button className="primary-button" type="submit">
          <Plus size={18} />
          Submit order
        </button>
        {notice && <p className="notice">{notice}</p>}
      </form>
    </section>
  );
}

function HoldingsPanel({ holdings }) {
  return (
    <section className="panel holdings-panel page-panel">
      <div className="panel-header compact">
        <div>
          <p>Holdings</p>
          <h2>Portfolio positions</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ticker</th>
              <th>Qty</th>
              <th>Avg price</th>
              <th>Market value</th>
              <th>P/L</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((item) => (
              <tr key={item.stock_id}>
                <td>
                  <strong>{item.ticker}</strong>
                  <span>{item.company_name}</span>
                </td>
                <td>{number.format(item.quantity)}</td>
                <td>{currency.format(item.avg_purchase_price)}</td>
                <td>{currency.format(item.market_value)}</td>
                <td className={item.unrealized_profit_loss >= 0 ? "positive-text" : "negative-text"}>
                  {currency.format(item.unrealized_profit_loss)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AllocationPanel({ pieColors, sectorData }) {
  return (
    <section className="panel allocation-panel">
      <div className="panel-header compact">
        <div>
          <p>Diversification</p>
          <h2>Sector allocation</h2>
        </div>
      </div>
      <div className="pie-layout">
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie data={sectorData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
              {sectorData.map((entry, index) => (
                <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => currency.format(value)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="legend-list">
          {sectorData.map((item, index) => (
            <span key={item.name}>
              <i style={{ background: pieColors[index % pieColors.length] }} />
              {item.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function MarketPanel({ compact = false, setSelectedStockId, stocks, wide = false }) {
  return (
    <section className={`panel market-panel ${wide ? "page-panel" : ""}`}>
      <div className="panel-header compact">
        <div>
          <p>Market</p>
          <h2>{compact ? "Live stocks" : "Stocks"}</h2>
        </div>
        <span className="live-chip"><Radio size={14} />Live</span>
      </div>
      <div className={wide ? "stock-grid" : "stock-list"}>
        {stocks.map((stock) => (
          <button key={stock.stock_id} onClick={() => setSelectedStockId(String(stock.stock_id))}>
            <span>
              <strong>{stock.ticker}</strong>
              <small>{stock.company_name || stock.sector}</small>
            </span>
            <span>
              <strong>{currency.format(Number(stock.current_price) || 0)}</strong>
              <small className={(Number(stock.change) || 0) >= 0 ? "positive-text" : "negative-text"}>
                {(Number(stock.change) || 0) >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {formatPercent(stock.change)}
              </small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function OrdersPanel({ orders, wide = false }) {
  return (
    <section className={`panel orders-panel ${wide ? "page-panel" : ""}`}>
      <div className="panel-header compact">
        <div>
          <p>Activity</p>
          <h2>Recent orders</h2>
        </div>
      </div>
      <div className="activity-list">
        {orders.map((order) => (
          <div className="activity-item" key={order.order_id}>
            <Clock3 size={18} />
            <div>
              <strong>{String(order.side || "").toUpperCase()} {order.quantity} {order.ticker}</strong>
              <span>{order.type} order - {order.created_at}</span>
            </div>
            <em className={order.status === "filled" ? "filled" : "pending"}>{order.status}</em>
          </div>
        ))}
      </div>
    </section>
  );
}

function AlertsPanel({ alerts, wide = false }) {
  return (
    <section className={`panel alerts-panel ${wide ? "page-panel" : ""}`}>
      <div className="panel-header compact">
        <div>
          <p>Risk monitor</p>
          <h2>Price alerts</h2>
        </div>
      </div>
      <div className="activity-list">
        {alerts.map((alert) => (
          <div className="activity-item" key={alert.alert_id}>
            <AlertTriangle size={18} />
            <div>
              <strong>{alert.ticker}</strong>
              <span>{String(alert.condition_type).replace("_", " ")} {currency.format(alert.threshold_value)}</span>
            </div>
            <em className={alert.is_triggered ? "filled" : "pending"}>{alert.is_triggered ? "sent" : "armed"}</em>
          </div>
        ))}
      </div>
    </section>
  );
}

function NewsPanel({ news }) {
  return (
    <section className="panel page-panel">
      <div className="panel-header compact">
        <div>
          <p>Market data</p>
          <h2>Stock news</h2>
        </div>
      </div>
      <div className="news-list">
        {news.length === 0 && <EmptyState text="No market news has been added yet." />}
        {news.map((item) => (
          <article className="news-item" key={item.news_id}>
            <span>{item.ticker} · {item.source || "Market source"} · {item.published_at}</span>
            <h3>{item.headline}</h3>
            <p>{item.summary}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function FeesPanel({ fees }) {
  return (
    <section className="panel page-panel">
      <div className="panel-header compact">
        <div>
          <p>Billing</p>
          <h2>Fee structures</h2>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tier</th>
              <th>Type</th>
              <th>Fee value</th>
              <th>Min volume</th>
              <th>Effective from</th>
            </tr>
          </thead>
          <tbody>
            {fees.map((fee) => (
              <tr key={fee.fee_structure_id}>
                <td>{fee.membership_tier}</td>
                <td>{fee.fee_type}</td>
                <td>{fee.fee_type === "percentage" ? `${fee.fee_value}%` : currency.format(fee.fee_value)}</td>
                <td>{currency.format(fee.min_transaction_volume)}</td>
                <td>{String(fee.effective_from).slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NotificationsPanel({ notifications }) {
  return (
    <section className="panel page-panel">
      <div className="panel-header compact">
        <div>
          <p>Account</p>
          <h2>Notifications</h2>
        </div>
      </div>
      <div className="activity-list">
        {notifications.length === 0 && <EmptyState text="No notifications yet." />}
        {notifications.map((item) => (
          <div className="activity-item" key={item.notification_id}>
            <Bell size={18} />
            <div>
              <strong>{item.title || item.notification_type}</strong>
              <span>{item.message} - {item.created_at}</span>
            </div>
            <em className={item.is_read ? "filled" : "pending"}>{item.is_read ? "read" : "new"}</em>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyState({ text }) {
  return <p className="empty-state">{text}</p>;
}

export default App;
