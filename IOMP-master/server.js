// server.js
const express    = require('express');
const bodyParser = require('body-parser');
const cors       = require('cors');
const fs         = require('fs');
const path       = require('path');
const { PythonShell } = require('python-shell');
const nodemailer = require('nodemailer');
<<<<<<< HEAD
const app  = express();
const port = 5000
const ALPHA_VANTAGE_KEY = 'ZOWEIXKNV38XSERH';
const { exec } = require('child_process');
=======
const axios      = require('axios'); // Added axios for Alpha Vantage calls
const app  = express();
const port = 5000
const ALPHA_VANTAGE_KEY = process.env.ALPHA_VANTAGE_KEY || 'ZOWEIXKNV38XSERH';
// Removed child_process exec usage in favor of PythonShell for Windows compatibility
>>>>>>> 490fc0c (update of ARIMA model)

app.use(cors());
app.use(bodyParser.json());

const DATA_DIR     = __dirname;
const GOAL_FILE    = path.join(DATA_DIR, 'goal.json');
<<<<<<< HEAD
const TX_FILE      = path.join(DATA_DIR, 'transactions.json');
const BALANCE_FILE = path.join(DATA_DIR, 'balance.json');
=======
const BUDGET_FILE  = path.join(DATA_DIR, 'budget.json');
const TX_FILE      = path.join(DATA_DIR, 'transactions.json');
const BALANCE_FILE = path.join(DATA_DIR, 'balance.json');
const MARKET_INSIGHTS_FILE = path.join(DATA_DIR, 'market_insights.json'); // New file for market insights
>>>>>>> 490fc0c (update of ARIMA model)

// ────────────────────────────────
// In‑memory state
// ────────────────────────────────
let goal         = 0;
let transactions = [];
let balance      = 0;
let income       = 0;

<<<<<<< HEAD
=======
// New global variables for market insights
let marketInsightsInterval = null;
let currentRiskLabel = 'Moderate'; // Default risk label, will be updated by user's survey
let currentSymbolIndex = 0; // Rotate symbols for 15s cadence

// Constants for market insights
const POLLING_INTERVAL = 15000; // 15 seconds
const TARGET_SYMBOLS = ['IBM', 'MSFT', 'GOOGL', 'SPY', 'BTC-USD']; // Added BTC for crypto insights

>>>>>>> 490fc0c (update of ARIMA model)
// Your categories
const EXPENSE_CATEGORIES = {
  Essentials:     ['Rent', 'Needy Shopping', 'Food'],
  NonEssentials:  ['Dinning', 'Casual Shopping', 'Entertainment'],
  Investments:    ['Savings', 'Bank Deposit', 'Stock Investment', 'Crypto Investment', 'Investment Funds'],
  Miscellaneous:  ['Others']
};
const INCOME_CATEGORIES = ['Salary'];

// Utility: load or init a JSON file
function loadData(filePath, defaultValue) {
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  }
  fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2));
  return defaultValue;
}
function saveData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Map a subcategory → main category
function categorizeTransaction(sub) {
  for (const [main, subs] of Object.entries(EXPENSE_CATEGORIES)) {
    if (subs.includes(sub)) return main;
  }
  if (INCOME_CATEGORIES.includes(sub)) return 'Income';
  return 'Miscellaneous';
}

// Recompute total `income` from all Salary transactions
function recalcIncome() {
  income = transactions
    .filter(tx => tx.category === 'Income' && tx.subcategory === 'Salary')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

// On startup, load from disk
function init() {
  const defaultBudgetLimits = {
    essentialsLimit: income * 0.5,
    nonEssentialsLimit: income * 0.3,
    investmentsLimit: income * 0.2
  };

<<<<<<< HEAD
  const savedData = loadData(GOAL_FILE, { 
    goal: 0,
    budgetLimits: defaultBudgetLimits 
  });

  goal = savedData.goal;
  transactions = loadData(TX_FILE, []);
  balance = loadData(BALANCE_FILE, { balance: 0 }).balance;
  recalcIncome();
=======
  const savedData = loadData(GOAL_FILE, { goal: 0 });
  goal = savedData.goal || 0;
  transactions = loadData(TX_FILE, []);
  balance = loadData(BALANCE_FILE, { balance: 0 }).balance;
  recalcIncome();
  loadData(MARKET_INSIGHTS_FILE, []); // Initialize market insights file

  // Initialize budget config if missing
  const existingBudget = loadData(BUDGET_FILE, null);
  if (!existingBudget) {
    const defaultBudget = {
      incomeBaseline: income || 0,
      allocations: { essentialsPct: 50, nonEssentialsPct: 30, investmentsPct: 20 },
      lastUpdated: new Date().toISOString()
    };
    saveData(BUDGET_FILE, defaultBudget);
  }
>>>>>>> 490fc0c (update of ARIMA model)
}
init();

// 50/30/20 breakdown
<<<<<<< HEAD
function calculateBudgetBreakdown() {
  // Load saved budget limits
  const savedData = loadData(GOAL_FILE, {
    budgetLimits: {
      essentialsLimit: income * 0.5,
      nonEssentialsLimit: income * 0.3,
      investmentsLimit: income * 0.2
    }
  });

  const {
    essentialsLimit = income * 0.5,
    nonEssentialsLimit = income * 0.3,
    investmentsLimit = income * 0.2
  } = savedData.budgetLimits || {};

  // Calculate current spending
  const spending = { essentials: 0, nonEssentials: 0, investments: 0 };
  for (const tx of transactions) {
    if (tx.category === 'Essentials') spending.essentials += tx.amount;
    else if (tx.category === 'NonEssentials') spending.nonEssentials += tx.amount;
    else if (tx.category === 'Investments') spending.investments += tx.amount;
  }

  return {
=======
function startOfMonth(date = new Date()) {
  const d = new Date(date);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function computeIncomeBaseline() {
  // Use last 3 full months of income if available; fallback to rolling 90 days; else use current income
  const now = new Date();
  const txIncome = transactions.filter(tx => tx.type === 'income' && tx.subcategory === 'Salary');
  if (txIncome.length === 0) return income || 0;

  // Group incomes by YYYY-MM
  const byMonth = txIncome.reduce((acc, tx) => {
    const d = new Date(tx.date);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;
    acc[key] = (acc[key] || 0) + tx.amount;
    return acc;
  }, {});
  const months = Object.keys(byMonth).sort();
  const last3 = months.slice(-3).map(m => byMonth[m]).filter(v => typeof v === 'number');
  if (last3.length > 0) {
    const sorted = [...last3].sort((a,b)=>a-b);
    const median = sorted[Math.floor(sorted.length/2)];
    return median;
  }
  // Rolling 90-day average projected to 30 days
  const ninetyDaysAgo = new Date(now.getTime() - 90*86400000);
  const recent = txIncome.filter(tx => new Date(tx.date) >= ninetyDaysAgo);
  if (recent.length > 0) {
    const sum = recent.reduce((s,tx)=>s+tx.amount,0);
    const avgDaily = sum / 90;
    return avgDaily * 30;
  }
  return income || 0;
}

function getBudgetConfig() {
  const cfg = loadData(BUDGET_FILE, null) || {};
  const baseline = typeof cfg.incomeBaseline === 'number' && cfg.incomeBaseline > 0
    ? cfg.incomeBaseline
    : computeIncomeBaseline();
  const allocations = cfg.allocations || { essentialsPct: 50, nonEssentialsPct: 30, investmentsPct: 20 };
  const totalPct = (allocations.essentialsPct || 0) + (allocations.nonEssentialsPct || 0) + (allocations.investmentsPct || 0);
  const normalized = totalPct > 0 ? allocations : { essentialsPct: 50, nonEssentialsPct: 30, investmentsPct: 20 };
  return { baseline, allocations: normalized };
}

function calculateBudgetBreakdown() {
  const { baseline, allocations } = getBudgetConfig();
  const essentialsLimit = baseline * (allocations.essentialsPct/100);
  const nonEssentialsLimit = baseline * (allocations.nonEssentialsPct/100);
  const investmentsLimit = baseline * (allocations.investmentsPct/100);

  // Month-to-date spending only
  const monthStart = startOfMonth();
  const mtd = transactions.filter(tx => new Date(tx.date) >= monthStart);

  const spending = { essentials: 0, nonEssentials: 0, investments: 0 };
  for (const tx of mtd) {
    if (tx.category === 'Essentials' && tx.type === 'expense') spending.essentials += tx.amount;
    else if (tx.category === 'NonEssentials' && tx.type === 'expense') spending.nonEssentials += tx.amount;
    else if (tx.category === 'Investments' && tx.type === 'expense') spending.investments += tx.amount;
  }

  return {
    incomeBaseline: baseline,
    allocations,
>>>>>>> 490fc0c (update of ARIMA model)
    essentialsLimit,
    nonEssentialsLimit,
    investmentsLimit,
    spending,
    budgetStatus: {
      essentialsStatus: spending.essentials <= essentialsLimit,
      nonEssentialsStatus: spending.nonEssentials <= nonEssentialsLimit,
<<<<<<< HEAD
      investmentsStatus: spending.investments <= investmentsLimit
    }
=======
      investmentsStatus: spending.investments >= investmentsLimit // invest more is good
    },
    period: { start: monthStart.toISOString(), end: new Date().toISOString() }
>>>>>>> 490fc0c (update of ARIMA model)
  };
}

// ────────────────────────────────
// RISK‑MAPPING & ASSET‑DATA mocks
// ────────────────────────────────
const RISK_MAPPING = {
  Conservative: {
    description: "Prefers capital preservation over growth",
    suggestions: [
      { ticker: "BND", name: "Total Bond Market ETF", api: "bond" },
      { ticker: "GOVT", name: "US Treasury Bond ETF", api: "bond" }
    ]
  },
  Moderate: {
    description: "Balanced approach between growth and safety",
    suggestions: [
      { ticker: "SPY", name: "S&P 500 ETF", api: "stock" },
      { ticker: "AGG", name: "Core US Aggregate Bond ETF", api: "bond" }
    ]
  },
  Growth: {
    description: "Focuses on long‑term growth potential",
    suggestions: [
      { ticker: "VTI", name: "Total Stock Market ETF", api: "stock" },
      { ticker: "QQQ", name: "Nasdaq‑100 ETF", api: "stock" }
    ]
  },
  Aggressive: {
    description: "Seeks maximum returns with high risk tolerance",
    suggestions: [
      { ticker: "ARKK", name: "Innovation ETF", api: "stock" },
      { ticker: "BTC-USD", name: "Bitcoin", api: "crypto" }
    ]
  }
};

// Simple time‑series generator
function generateMockAssetData(ticker) {
  const base = {
    BND: 80, GOVT: 85,
    SPY: 450, AGG:110,
    VTI:220, QQQ:350,
    ARKK:50, "BTC-USD":40000
  }[ticker] || 100;
  const labels = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.now() - (11 - i)*30*86400000)
      .toLocaleDateString('en-US',{month:'short'})
  );
  const values = labels.map((_,i) =>
    base * (1 + ((Math.random()*0.2 - 0.1))*(1 + i*0.02))
  );
  return { labels, values };
}

<<<<<<< HEAD
=======
// Helper to get current risk label (can be improved to fetch from actual survey)
async function getRiskLabel() {
    // In a real application, you would fetch this from a user's profile or a completed survey.
    // For this implementation, we'll use the global currentRiskLabel which can be set
    // by a previous call to /api/assess-risk or default.
    return currentRiskLabel;
}

// Helper to generate market suggestions based on ARIMA slope and risk profile
function generateMarketSuggestion(slope, riskLabel, symbol) {
    let suggestions = [];
    const threshold = 0.01; // Define a threshold for significant change

    if (slope > threshold) {
        // Positive change
        switch (riskLabel) {
            case 'Conservative':
                suggestions.push(`${symbol}: Trending up. Prefer holding; rebalance to stay within conservative allocation.`);
                break;
            case 'Moderate':
                suggestions.push(`${symbol}: Trending up. Consider a small add within plan; avoid chasing.`);
                break;
            case 'Growth':
            case 'Aggressive':
                suggestions.push(`${symbol}: Strong uptrend. Consider adding on pullbacks; ensure risk limits.`);
                break;
            default:
                suggestions.push(`${symbol}: Uptrend. Consider holding or modest adds.`);
        }
    } else if (slope < -threshold) {
        // Negative change
        switch (riskLabel) {
            case 'Conservative':
                suggestions.push(`${symbol}: Trending down. Do not buy now; consider trimming or shifting to safer assets.`);
                break;
            case 'Moderate':
                suggestions.push(`${symbol}: Downtrend. Avoid new buys; consider small reduction or hedge.`);
                break;
            case 'Growth':
            case 'Aggressive':
                suggestions.push(`${symbol}: Sharp decline. Don't buy now; consider risk control or hedging.`);
                break;
            default:
                suggestions.push(`${symbol}: Downtrend. Avoid entries; manage risk.`);
        }
    } else {
        suggestions.push(`${symbol}: Stable trend. Hold and monitor.`);
    }
    return suggestions;
}

// Core function to fetch, analyze, and store market data
async function fetchAndAnalyzeMarketData() {
    console.log('Fetching and analyzing market data...');
    const insights = loadData(MARKET_INSIGHTS_FILE, []);
    const timestamp = new Date().toISOString();
    const riskLabel = await getRiskLabel(); // Get the current risk label

    // Process exactly one symbol per tick to respect API limits and provide 15s updates
    const symbol = TARGET_SYMBOLS[currentSymbolIndex];
    currentSymbolIndex = (currentSymbolIndex + 1) % TARGET_SYMBOLS.length;

    try {
            // Fetch daily time series data from Alpha Vantage
            let response;
            let dataPoints;
            const isCrypto = symbol.includes('-');
            if (isCrypto) {
                const [crypto, fiat] = symbol.split('-');
                response = await axios.get(
                    `https://www.alphavantage.co/query?function=DIGITAL_CURRENCY_DAILY&symbol=${crypto}&market=${fiat}&apikey=${ALPHA_VANTAGE_KEY}`
                );
                const timeSeries = response.data['Time Series (Digital Currency Daily)'];
                if (!timeSeries || Object.keys(timeSeries).length === 0) {
                    console.warn(`No digital currency daily data for ${symbol}. Skipping ARIMA analysis.`);
                    return;
                }
                dataPoints = Object.entries(timeSeries).map(([date, values]) => ({
                    time: date,
                    value: parseFloat(values['4a. close (USD)'])
                })).slice(0, 100).reverse();
            } else {
                response = await axios.get(
                    `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${ALPHA_VANTAGE_KEY}`
                );
                const timeSeries = response.data['Time Series (Daily)'];
                if (!timeSeries || Object.keys(timeSeries).length === 0) {
                    console.warn(`No time series daily data for ${symbol}. Skipping ARIMA analysis.`);
                    return;
                }
                dataPoints = Object.entries(timeSeries).map(([date, values]) => ({
                    time: date,
                    value: parseFloat(values['4. close'])
                })).slice(0, 100).reverse();
            }

            // Run ARIMA model via PythonShell
            const pythonScriptPath = path.join(__dirname, 'model', 'arima_model.py');
            const options = {
                mode: 'json',
                scriptPath: path.dirname(pythonScriptPath),
                args: [JSON.stringify(dataPoints)]
            };

            const results = await PythonShell.run(path.basename(pythonScriptPath), options);
            const arimaResult = results[0];

            if (arimaResult.status === 'success') {
                const { forecast, overall_slope } = arimaResult;
                const alertType = overall_slope > 0.01 ? 'Positive Change' : (overall_slope < -0.01 ? 'Negative Change' : 'Stable');
                const suggestions = generateMarketSuggestion(overall_slope, riskLabel, symbol);

                insights.push({
                    timestamp,
                    symbol,
                    currentPrice: dataPoints[dataPoints.length - 1].value,
                    arimaForecast: forecast,
                    overallSlope: overall_slope,
                    alert: alertType,
                    suggestions,
                    riskLabel // Include the risk label used for this insight
                });
                console.log(`Market insight for ${symbol}: Alert - ${alertType}, Slope - ${overall_slope.toFixed(4)}`);
            } else {
                console.error(`ARIMA analysis failed for ${symbol}: ${arimaResult.message}`);
            }

    } catch (error) {
        console.error(`Error fetching or analyzing data for ${symbol}:`, error.message);
    }
    saveData(MARKET_INSIGHTS_FILE, insights);
    console.log('Market data analysis complete.');
}

>>>>>>> 490fc0c (update of ARIMA model)
// ────────────────────────────────
// 1) Goals
// ────────────────────────────────

app.post('/api/update-goal', (req, res) => {
  const { newGoal } = req.body;
<<<<<<< HEAD
  
  if (typeof newGoal !== 'number' || newGoal <= 0) {
    return res.status(400).json({ message: 'Invalid goal value' });
  }

  // Recalculate the budget limits based on the updated goal
  const updatedBudgetLimits = {
    essentialsLimit: newGoal * 0.5,  // 50% of the goal for essentials
    nonEssentialsLimit: newGoal * 0.3,  // 30% of the goal for non-essentials
    investmentsLimit: newGoal * 1  // 20% of the goal for investments (this will change)
  };

  // Save the new goal and updated budget limits to goal.json
  const updatedGoalData = {
    goal: newGoal,
    budgetLimits: updatedBudgetLimits
  };

  // Save data to the goal.json file
  saveData(GOAL_FILE, updatedGoalData);

  // Send the updated goal and budget limits in the response
  res.json({
    message: 'Goal updated successfully',
    goal: newGoal,
    budgetLimits: updatedBudgetLimits
  });
=======
  if (typeof newGoal !== 'number' || newGoal <= 0) {
    return res.status(400).json({ message: 'Invalid goal value' });
  }
  goal = newGoal;
  saveData(GOAL_FILE, { goal });
  // Budgets are no longer derived from goal
  const breakdown = calculateBudgetBreakdown();
  res.json({ message: 'Savings goal updated', goal, budget: breakdown });
>>>>>>> 490fc0c (update of ARIMA model)
});

app.get('/api/get-goal',   (req,res) => res.json({ goal }));
app.post('/api/save-goal', (req,res) => {
  const { goal: g } = req.body;
  if (isNaN(g)) return res.status(400).json({ message:'Invalid goal' });
  goal = g;
  saveData(GOAL_FILE, { goal });
  res.json({ message:'Goal saved', goal });
});

// ────────────────────────────────
// 2) Transactions
// ────────────────────────────────
app.post('/api/add-transaction', (req,res) => {
  const { amount, subcategory } = req.body;
  if (typeof amount !== 'number' || !subcategory) {
    return res.status(400).json({ message:'Missing amount or subcategory' });
  }
  const mainCat = categorizeTransaction(subcategory);
  const type    = mainCat==='Income' ? 'income' : 'expense';
  const tx = { amount, subcategory, category:mainCat, type, date:new Date().toISOString() };
  transactions.push(tx);
  saveData(TX_FILE, transactions);

  if (type==='income') {
    income  += amount;
    balance += amount;
<<<<<<< HEAD
    goal    += amount;
    
    // Recalculate the budget limits based on the updated income
    const updatedBudgetLimits = {
      essentialsLimit: income * 0.5,
      nonEssentialsLimit: income * 0.3,
      investmentsLimit: income * 0.2
    };

    // Save the updated goal and budget limits
    saveData(GOAL_FILE, { goal, budgetLimits: updatedBudgetLimits });
=======
    // Do not tie budgets to goal anymore; optionally update baseline if not set
    const cfg = loadData(BUDGET_FILE, null) || {};
    if (!cfg.incomeBaseline || cfg.incomeBaseline <= 0) {
      cfg.incomeBaseline = computeIncomeBaseline();
      cfg.lastUpdated = new Date().toISOString();
      saveData(BUDGET_FILE, cfg);
    }
>>>>>>> 490fc0c (update of ARIMA model)
  } else {
    balance -= amount;
  }
  saveData(BALANCE_FILE, { balance });
  recalcIncome();

  res.json({ message:'Transaction added', balance, transactions });
});

app.get('/api/get-transactions', (req,res) => res.json({ transactions }));
app.get('/api/get-balance',      (req,res) => res.json({ balance }));

// Improved checkBudgetRisk function
app.get("/api/check-budget-risk", (req, res) => {
  checkBudgetRisk(req, res).catch(error => {
      console.error('Unhandled error in checkBudgetRisk:', error);
      res.status(500).json({
          status: 'error',
          message: 'Internal server error during risk assessment'
      });
  });
});

async function checkBudgetRisk(req, res) {
  try {
<<<<<<< HEAD
      // Load and validate data
      const transactions = loadData(TX_FILE, []);
      const { budgetLimits } = loadData(GOAL_FILE, {
          budgetLimits: {
              essentialsLimit: 1,  // Avoid division by zero
              nonEssentialsLimit: 1,
              investmentsLimit: 1
          }
      });

      // Calculate spending totals
      const spending = transactions.reduce((acc, tx) => {
          if (tx.type === 'expense' && acc[tx.category] !== undefined) {
              acc[tx.category] += tx.amount;
          }
          return acc;
      }, {
          Essentials: 0,
          NonEssentials: 0,
          Investments: 0
      });

      // Calculate usage percentages
      const usage = {
          essentials: (spending.Essentials / budgetLimits.essentialsLimit) * 100,
          nonEssentials: (spending.NonEssentials / budgetLimits.nonEssentialsLimit) * 100,
          investments: (spending.Investments / budgetLimits.investmentsLimit) * 100
      };

      // Execute Python script
      const { stdout, stderr } = await promisify(exec)(
          `python ${path.join(__dirname, 'risk_cluster.py')} '${JSON.stringify(usage)}'`
      );

      const result = JSON.parse(stdout);
      if (result.status !== 'success') {
          throw new Error(result.message);
=======
      // Use monthly budget config and month-to-date spending
      const breakdown = calculateBudgetBreakdown();
      const budgetLimits = {
          essentialsLimit: breakdown.essentialsLimit || 1,
          nonEssentialsLimit: breakdown.nonEssentialsLimit || 1,
          investmentsLimit: breakdown.investmentsLimit || 1
      };

      // Usage percentages from MTD spending
      const usage = {
          essentials: (breakdown.spending.essentials / budgetLimits.essentialsLimit) * 100,
          nonEssentials: (breakdown.spending.nonEssentials / budgetLimits.nonEssentialsLimit) * 100,
          investments: (breakdown.spending.investments / budgetLimits.investmentsLimit) * 100
      };

      // Execute Python script via PythonShell (robust on Windows)
      const pythonScriptPath = path.join(__dirname, 'risk_cluster.py');
      const results = await PythonShell.run(path.basename(pythonScriptPath), {
          mode: 'json',
          scriptPath: path.dirname(pythonScriptPath),
          args: [JSON.stringify(usage)]
      });

      const result = results[0];
      if (!result || result.status !== 'success') {
          throw new Error(result?.message || 'Risk script failed');
>>>>>>> 490fc0c (update of ARIMA model)
      }

      // Generate recommendations
      const recommendations = [];
      const { risk_levels } = result;

      if (risk_levels.essentials === 'high') {
          recommendations.push("Urgent: Reduce essential spending immediately");
      }

      if (risk_levels.nonEssentials === 'high') {
          recommendations.push("Warning: Cut discretionary spending");
      }

      if (risk_levels.investments === 'low' && usage.investments < 50) {
          recommendations.push("Consider increasing investments");
      }

      // Prepare response
      res.json({
          status: 'success',
          riskLevels: risk_levels,
          spending: {
              essentials: {
<<<<<<< HEAD
                  spent: spending.Essentials,
=======
                  spent: breakdown.spending.essentials,
>>>>>>> 490fc0c (update of ARIMA model)
                  limit: budgetLimits.essentialsLimit,
                  percentage: usage.essentials
              },
              nonEssentials: {
<<<<<<< HEAD
                  spent: spending.NonEssentials,
=======
                  spent: breakdown.spending.nonEssentials,
>>>>>>> 490fc0c (update of ARIMA model)
                  limit: budgetLimits.nonEssentialsLimit,
                  percentage: usage.nonEssentials
              },
              investments: {
<<<<<<< HEAD
                  spent: spending.Investments,
=======
                  spent: breakdown.spending.investments,
>>>>>>> 490fc0c (update of ARIMA model)
                  limit: budgetLimits.investmentsLimit,
                  percentage: usage.investments
              }
          },
          recommendations: recommendations.length ? recommendations : ["All categories within safe limits"],
          lastUpdated: new Date().toISOString()
      });

  } catch (error) {
      console.error('Risk assessment failed:', error);
      res.status(500).json({
          status: 'error',
          message: 'Failed to assess budget risk',
          details: error.message
      });
  }
}

<<<<<<< HEAD
// Helper to promisify exec
const promisify = require('util').promisify;

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
=======
>>>>>>> 490fc0c (update of ARIMA model)
// ────────────────────────────────
// 3) Summaries & breakdowns
// ────────────────────────────────
app.get('/api/get-category-summary', (req,res) => {
  const summary = { Essentials:0, NonEssentials:0, Investments:0, Miscellaneous:0, Income:0 };
  for (const tx of transactions) {
    if (summary.hasOwnProperty(tx.category)) summary[tx.category] += tx.amount;
  }
  res.json({ summary });
});

app.get('/api/monthly-summary', (req,res) => {
  let inc = 0, exp = 0;
  for (const tx of transactions) {
    tx.type==='income' ? inc+=tx.amount : exp+=tx.amount;
  }
  const remaining = inc - exp;
  res.json({ income:inc, expenses:exp, remaining, goal, goalReached: remaining>=goal });
});

app.get('/api/budget-breakdown', (req,res) => {
  res.json(calculateBudgetBreakdown());
});

<<<<<<< HEAD
app.post('/api/budget-breakdown', (req, res) => {
  const { newLimit } = req.body;
  
  if (typeof newLimit !== 'number' || newLimit < 0) {
    return res.status(400).json({ error: 'Invalid investments limit' });
  }

  // Load current data
  const currentData = loadData(GOAL_FILE, {
    goal: 0,
    budgetLimits: {
      essentialsLimit: income * 0.5,
      nonEssentialsLimit: income * 0.3,
      investmentsLimit: income * 0.2
    }
  });

  // Update only the investments limit
  currentData.budgetLimits.investmentsLimit = newLim;

  // Save back to file
  saveData(GOAL_FILE, currentData);

  // Return the updated budget breakdown using the new limit
  const breakdown = calculateBudgetBreakdown();
  breakdown.investmentsLimit = investmentsLimit; // Ensure immediate update
  
  res.json(breakdown);
=======
// New: configurable budget settings
app.get('/api/budget/config', (req, res) => {
  const { baseline, allocations } = getBudgetConfig();
  res.json({ incomeBaseline: baseline, allocations });
});

app.post('/api/budget/config', (req, res) => {
  const { incomeBaseline, allocations } = req.body || {};
  let baseline = Number(incomeBaseline);
  if (!Number.isFinite(baseline) || baseline < 0) {
    baseline = computeIncomeBaseline();
  }
  const safeAlloc = allocations || {};
  const e = Number(safeAlloc.essentialsPct);
  const n = Number(safeAlloc.nonEssentialsPct);
  const i = Number(safeAlloc.investmentsPct);
  const valid = [e,n,i].every(v => Number.isFinite(v) && v >= 0);
  const sum = (e||0)+(n||0)+(i||0);
  if (!valid || Math.abs(sum - 100) > 0.001) {
    return res.status(400).json({ error: 'Allocations must be non-negative and sum to 100' });
  }
  const cfg = { incomeBaseline: baseline, allocations: { essentialsPct: e, nonEssentialsPct: n, investmentsPct: i }, lastUpdated: new Date().toISOString() };
  saveData(BUDGET_FILE, cfg);
  return res.json({ message: 'Budget configuration saved', config: cfg, breakdown: calculateBudgetBreakdown() });
>>>>>>> 490fc0c (update of ARIMA model)
});

// ────────────────────────────────
// 4) Risk assessment
// ────────────────────────────────
// In server.js - update the assess-risk endpoint
app.post('/api/assess-risk', (req, res) => {
  const { responses } = req.body;
  if (!responses || Object.keys(responses).length !== 30) {
    return res.status(400).json({ error: 'Invalid survey responses' });
  }

  PythonShell.run(
    'random_forest_predict.py', 
    {
      scriptPath: path.join(__dirname, 'model'),
      args: [JSON.stringify(responses)]
    },
    (err, output) => {
      if (err) {
        console.error('PythonShell error:', err);
        return res.status(500).json({ error: 'Risk assessment failed' });
      }
      if (!output || output.length === 0) {
        return res.status(500).json({ error: 'No output from Python script' });
      }
      
      const risk_label = output[0].trim();
<<<<<<< HEAD
=======
      currentRiskLabel = risk_label; // Update global risk label
>>>>>>> 490fc0c (update of ARIMA model)
      const risk_score = Object.values(responses).reduce((a, b) => a + b, 0);
      
      res.json({ 
        risk_label, 
        risk_score,
        suggestions: RISK_MAPPING[risk_label]?.suggestions || []
      });
    }
  );
});

// ────────────────────────────────
// 5) Risk‑mapping & Asset data
// ────────────────────────────────
app.get('/api/risk-mapping', (req,res) => {
  res.json(RISK_MAPPING);
});

app.get('/api/asset-data', (req,res) => {
  const { ticker } = req.query;
  if (!ticker) return res.status(400).json({ error:'ticker is required' });
  // ignore req.query.api for now
  const data = generateMockAssetData(ticker);
  res.json(data);
});

// ────────────────────────────────
// 6) Mock live‑market
// ────────────────────────────────
app.get('/api/live-market', (req,res) => {
  const mock = [{
    symbol: '^GSPC',
    price: 4500.32,
    change: 12.45,
    changePercent: 0.28,
    data: Array.from({length:30},(_,i)=>({
      time:  new Date(Date.now() - (29-i)*86400000).toISOString().split('T')[0],
      value: 4500 + Math.sin(i/3)*100 + Math.random()*50
    }))
  }];
  res.json(mock);
});

app.get('/api/alpha-vantage', async (req, res) => {
  const { symbol, function: func } = req.query;
<<<<<<< HEAD
  
  try {
    const response = await axios.get(
      `https://www.alphavantage.co/query?function=${func}&symbol=${symbol}&apikey=${ALPHA_VANTAGE_KEY}`
    );
    
    // Transform Alpha Vantage data to match your frontend format
    if (func === 'TIME_SERIES_DAILY') {
      const timeSeries = response.data['Time Series (Daily)'];
      const dataPoints = Object.entries(timeSeries).map(([date, values]) => ({
        time: date,
        value: parseFloat(values['4. close'])
      })).slice(0, 30).reverse(); // Last 30 days
      
      res.json({
        symbol,
        price: dataPoints[dataPoints.length - 1].value,
        change: dataPoints[dataPoints.length - 1].value - dataPoints[0].value,
        changePercent: ((dataPoints[dataPoints.length - 1].value - dataPoints[0].value) / dataPoints[0].value) * 100,
        data: dataPoints
      });
    } else {
      res.json(response.data);
    }
    
  } catch (err) {
    console.error('Alpha Vantage error:', err);
    res.status(500).json({ error: 'Failed to fetch market data' });
  }
});
=======
  try {
    const isCrypto = symbol && symbol.includes('-');
    let dataPoints = [];
    if (isCrypto) {
      const [crypto, fiat] = symbol.split('-');
      const response = await axios.get(
        `https://www.alphavantage.co/query?function=DIGITAL_CURRENCY_DAILY&symbol=${crypto}&market=${fiat}&apikey=${ALPHA_VANTAGE_KEY}`
      );
      const series = response.data['Time Series (Digital Currency Daily)'] || {};
      dataPoints = Object.entries(series).map(([date, values]) => ({
        time: date,
        value: parseFloat(values['4a. close (USD)'])
      })).slice(0, 30).reverse();
    } else {
      const response = await axios.get(
        `https://www.alphavantage.co/query?function=${func || 'TIME_SERIES_DAILY'}&symbol=${symbol}&apikey=${ALPHA_VANTAGE_KEY}`
      );
      const series = response.data['Time Series (Daily)'] || {};
      dataPoints = Object.entries(series).map(([date, values]) => ({
        time: date,
        value: parseFloat(values['4. close'])
      })).slice(0, 30).reverse();
    }

    if (!dataPoints.length) {
      return res.status(502).json({ error: 'No data returned from provider' });
    }

    return res.json({
      symbol,
      price: dataPoints[dataPoints.length - 1].value,
      change: dataPoints[dataPoints.length - 1].value - dataPoints[0].value,
      changePercent: ((dataPoints[dataPoints.length - 1].value - dataPoints[0].value) / dataPoints[0].value) * 100,
      data: dataPoints
    });
  } catch (err) {
    console.error('Alpha Vantage error:', err);
    return res.status(500).json({ error: 'Failed to fetch market data' });
  }
});

// ────────────────────────────────
// New Market Insights Endpoints
// ────────────────────────────────
app.post('/api/start-market-insights', (req, res) => {
    if (marketInsightsInterval) {
        return res.status(400).json({ message: 'Market insights already running.' });
    }
    // Run immediately and then every POLLING_INTERVAL
    fetchAndAnalyzeMarketData(); 
    marketInsightsInterval = setInterval(fetchAndAnalyzeMarketData, POLLING_INTERVAL);
    res.json({ message: 'Market insights started.' });
});

app.post('/api/stop-market-insights', (req, res) => {
    if (marketInsightsInterval) {
        clearInterval(marketInsightsInterval);
        marketInsightsInterval = null;
        res.json({ message: 'Market insights stopped.' });
    } else {
        res.status(400).json({ message: 'Market insights not running.' });
    }
});

app.get('/api/get-market-insights', (req, res) => {
    const insights = loadData(MARKET_INSIGHTS_FILE, []);
    res.json({ insights });
});

>>>>>>> 490fc0c (update of ARIMA model)
// ────────────────────────────────
// Start
// ────────────────────────────────
app.listen(port, () => {
  console.log(`🚀 Server listening on http://localhost:${port}`);
<<<<<<< HEAD
});
=======
});
>>>>>>> 490fc0c (update of ARIMA model)
