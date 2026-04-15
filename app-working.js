const express = require('express');
const app = express();
app.use(express.json());

// In-memory storage
const users = [];
let nextId = 1;

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Wallet API is running (in-memory mode)' });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'User already exists' });
  }
  
  const user = { id: nextId++, name, email, password, balance: 0 };
  users.push(user);
  
  res.json({ 
    success: true, 
    message: 'User registered',
    user: { id: user.id, name: user.name, email: user.email, balance: user.balance }
  });
});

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

app.post('/api/wallet/deposit', (req, res) => {
  const { email, amount } = req.body;
  const user = users.find(u => u.email === email);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  user.balance += amount;
  res.json({ success: true, message: `Deposited $${amount}`, balance: user.balance });
});

app.post('/api/wallet/withdraw', (req, res) => {
  const { email, amount } = req.body;
  const user = users.find(u => u.email === email);
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.balance < amount) return res.status(400).json({ error: 'Insufficient balance' });
  
  user.balance -= amount;
  res.json({ success: true, message: `Withdrew $${amount}`, balance: user.balance });
});

app.get('/api/wallet/balance/:email', (req, res) => {
  const user = users.find(u => u.email === req.params.email);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, balance: user.balance });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Wallet API RUNNING (in-memory mode)`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`\n📝 Test these commands in another PowerShell window:\n`);
  console.log(`# Register:`);
  console.log(`$body = '{\"name\":\"John\",\"email\":\"john@test.com\",\"password\":\"123\"}'`);
  console.log(`Invoke-WebRequest -Uri http://localhost:3000/api/auth/register -Method POST -Body $body -ContentType application/json\n`);
  console.log(`# Deposit:`);
  console.log(`$body = '{\"email\":\"john@test.com\",\"amount\":100}'`);
  console.log(`Invoke-WebRequest -Uri http://localhost:3000/api/wallet/deposit -Method POST -Body $body -ContentType application/json\n`);
});
