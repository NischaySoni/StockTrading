export const stocks = [
  {
    stock_id: 1,
    ticker: "RELIANCE",
    company_name: "Reliance Industries Ltd",
    sector: "Energy",
    exchange: "NSE",
    current_price: 2920.5,
    dividend_yield: 0.35,
    change: 1.42,
  },
  {
    stock_id: 2,
    ticker: "TCS",
    company_name: "Tata Consultancy Services Ltd",
    sector: "Information Technology",
    exchange: "NSE",
    current_price: 3845.75,
    dividend_yield: 1.2,
    change: 0.68,
  },
  {
    stock_id: 3,
    ticker: "HDFCBANK",
    company_name: "HDFC Bank Ltd",
    sector: "Financial Services",
    exchange: "NSE",
    current_price: 1688.4,
    dividend_yield: 1.1,
    change: -0.37,
  },
  {
    stock_id: 4,
    ticker: "INFY",
    company_name: "Infosys Ltd",
    sector: "Information Technology",
    exchange: "NSE",
    current_price: 1512.25,
    dividend_yield: 2.3,
    change: 1.05,
  },
  {
    stock_id: 5,
    ticker: "ITC",
    company_name: "ITC Ltd",
    sector: "Consumer Goods",
    exchange: "NSE",
    current_price: 438.9,
    dividend_yield: 3.05,
    change: -0.12,
  },
  {
    stock_id: 6,
    ticker: "SBIN",
    company_name: "State Bank of India",
    sector: "Financial Services",
    exchange: "NSE",
    current_price: 839.6,
    dividend_yield: 1.65,
    change: 0.41,
  },
  {
    stock_id: 7,
    ticker: "BHARTIARTL",
    company_name: "Bharti Airtel Ltd",
    sector: "Telecommunication",
    exchange: "NSE",
    current_price: 1426.8,
    dividend_yield: 0.58,
    change: -0.28,
  },
  {
    stock_id: 8,
    ticker: "LT",
    company_name: "Larsen & Toubro Ltd",
    sector: "Construction",
    exchange: "NSE",
    current_price: 3652.4,
    dividend_yield: 0.78,
    change: 0.73,
  },
  {
    stock_id: 9,
    ticker: "MARUTI",
    company_name: "Maruti Suzuki India Ltd",
    sector: "Automobile",
    exchange: "NSE",
    current_price: 12860.75,
    dividend_yield: 1.0,
    change: -0.19,
  },
  {
    stock_id: 10,
    ticker: "SUNPHARMA",
    company_name: "Sun Pharmaceutical Industries Ltd",
    sector: "Healthcare",
    exchange: "NSE",
    current_price: 1568.3,
    dividend_yield: 0.85,
    change: 0.52,
  },
];

export const account = {
  account_id: 1,
  user_name: "Aarav Sharma",
  account_name: "Aarav Personal Portfolio",
  account_type: "personal",
  membership_tier: "premium",
  cash_balance: 201531.25,
  currency_code: "INR",
};

export const holdings = [
  { stock_id: 1, ticker: "RELIANCE", company_name: "Reliance Industries Ltd", sector: "Energy", quantity: 10, avg_purchase_price: 2920.5, current_price: 2920.5 },
  { stock_id: 2, ticker: "TCS", company_name: "Tata Consultancy Services Ltd", sector: "Information Technology", quantity: 5, avg_purchase_price: 3845.75, current_price: 3845.75 },
  { stock_id: 4, ticker: "INFY", company_name: "Infosys Ltd", sector: "Information Technology", quantity: 12, avg_purchase_price: 1470.2, current_price: 1512.25 },
  { stock_id: 5, ticker: "ITC", company_name: "ITC Ltd", sector: "Consumer Goods", quantity: 40, avg_purchase_price: 421.1, current_price: 438.9 },
];

export const priceHistory = [
  { date: "Jun 12", value: 259000 },
  { date: "Jun 13", value: 261400 },
  { date: "Jun 14", value: 260750 },
  { date: "Jun 15", value: 264100 },
  { date: "Jun 16", value: 267850 },
  { date: "Jun 17", value: 270300 },
  { date: "Jun 18", value: 274510 },
];

export const orders = [
  { order_id: 1001, ticker: "RELIANCE", side: "buy", type: "market", quantity: 10, status: "filled", created_at: "2026-06-18 09:45" },
  { order_id: 1002, ticker: "TCS", side: "buy", type: "market", quantity: 5, status: "filled", created_at: "2026-06-18 10:10" },
  { order_id: 1003, ticker: "INFY", side: "buy", type: "limit", quantity: 8, status: "pending", created_at: "2026-06-19 11:20" },
  { order_id: 1004, ticker: "ITC", side: "sell", type: "limit", quantity: 15, status: "pending", created_at: "2026-06-19 13:05" },
];

export const alerts = [
  { alert_id: 1, ticker: "RELIANCE", condition_type: "price_above", threshold_value: 3000, is_triggered: false },
  { alert_id: 2, ticker: "INFY", condition_type: "price_below", threshold_value: 1450, is_triggered: false },
  { alert_id: 3, ticker: "ITC", condition_type: "price_above", threshold_value: 460, is_triggered: false },
];

export const watchlist = [
  { ticker: "RELIANCE", company_name: "Reliance Industries Ltd", price: 2920.5, change: 1.42 },
  { ticker: "HDFCBANK", company_name: "HDFC Bank Ltd", price: 1688.4, change: -0.37 },
  { ticker: "INFY", company_name: "Infosys Ltd", price: 1512.25, change: 1.05 },
  { ticker: "ITC", company_name: "ITC Ltd", price: 438.9, change: -0.12 },
  { ticker: "SBIN", company_name: "State Bank of India", price: 839.6, change: 0.41 },
  { ticker: "BHARTIARTL", company_name: "Bharti Airtel Ltd", price: 1426.8, change: -0.28 },
];
