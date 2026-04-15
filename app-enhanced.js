const express = require('express');
const app = express();
app.use(express.json());

// In-memory storage
const users = [];
const transactions = []; // New: store transaction history
let nextId = 1;
let nextTransactionId = 1;

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Wallet API is running with transaction history' });
});

// Register
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'User already exists' });
  }
  
  const user = { id: nextId++, name, email, password, balance: 0 };
  users.push(user);
  
  res.json({ 
    success: true, 
    message: 'User registered successfully',
    user: { id: user.id, name: user.name, email: user.email, balance: user.balance }
  });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  res.json({ 
    success: true, 
    message: 'Login successful',
    user: { id: user.id, name: user.name, email: user.email, balance: user.balance }
  });
});

// Deposit with transaction record
app.post('/api/wallet/deposit', (req, res) => {
  const { email, amount, description } = req.body;
  const user = users.find(u => u.email === email);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const previousBalance = user.balance;
  user.balance += amount;
  
  // Create transaction record
  const transaction = {
    id: nextTransactionId++,
    userId: user.id,
    email: user.email,
    type: 'deposit',
    amount: amount,
    previousBalance: previousBalance,
    newBalance: user.balance,
    description: description || 'Deposit to wallet',
    timestamp: new Date().toISOString()
  };
  transactions.push(transaction);
  
  res.json({ 
    success: true, 
    message: `Successfully deposited $${amount}`,
    balance: user.balance,
    transaction: transaction
  });
});

// Withdraw with transaction record
app.post('/api/wallet/withdraw', (req, res) => {
  const { email, amount, description } = req.body;
  const user = users.find(u => u.email === email);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.balance < amount) return res.status(400).json({ error: 'Insufficient balance' });
  
  const previousBalance = user.balance;
  user.balance -= amount;
  
  // Create transaction record
  const transaction = {
    id: nextTransactionId++,
    userId: user.id,
    email: user.email,
    type: 'withdrawal',
    amount: amount,
    previousBalance: previousBalance,
    newBalance: user.balance,
    description: description || 'Withdrawal from wallet',
    timestamp: new Date().toISOString()
  };
  transactions.push(transaction);
  
  res.json({ 
    success: true, 
    message: `Successfully withdrew $${amount}`,
    balance: user.balance,
    transaction: transaction
  });
});

// Get balance
app.get('/api/wallet/balance/:email', (req, res) => {
  const user = users.find(u => u.email === req.params.email);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, balance: user.balance, email: user.email });
});

// Get transaction history for a user
app.get('/api/wallet/transactions/:email', (req, res) => {
  const user = users.find(u => u.email === req.params.email);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const userTransactions = transactions.filter(t => t.email === req.params.email);
  res.json({ 
    success: true, 
    count: userTransactions.length,
    transactions: userTransactions 
  });
});

// Get all users (admin)
app.get('/api/users', (req, res) => {
  res.json({ 
    success: true, 
    count: users.length,
    users: users.map(u => ({ id: u.id, name: u.name, email: u.email, balance: u.balance }))
  });
});

// Get all transactions (admin)
app.get('/api/transactions', (req, res) => {
  res.json({ 
    success: true, 
    count: transactions.length,
    transactions: transactions 
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Wallet API RUNNING with Transaction History!`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`\n📝 Available Endpoints:\n`);
  console.log(`🔹 Health:        GET  /health`);
  console.log(`🔹 Register:      POST /api/auth/register`);
  console.log(`🔹 Login:         POST /api/auth/login`);
  console.log(`🔹 Deposit:       POST /api/wallet/deposit`);
  console.log(`🔹 Withdraw:      POST /api/wallet/withdraw`);
  console.log(`🔹 Balance:       GET  /api/wallet/balance/:email`);
  console.log(`🔹 Transactions:  GET  /api/wallet/transactions/:email`);
  console.log(`🔹 All Users:     GET  /api/users`);
  console.log(`🔹 All Trans:     GET  /api/transactions\n`);
});
