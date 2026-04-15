const express = require('express');
const app = express();
app.use(express.json());

const users = [];
const transactions = [];
let nextId = 1;
let nextTransactionId = 1;

app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>Digital Wallet</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container { max-width: 800px; margin: 50px auto; }
        .card {
            background: white;
            border-radius: 15px;
            padding: 30px;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        h1 { text-align: center; color: #667eea; margin-bottom: 10px; }
        .subtitle { text-align: center; color: #666; margin-bottom: 30px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 8px; font-weight: bold; color: #333; }
        input {
            width: 100%;
            padding: 12px;
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            font-size: 16px;
        }
        button {
            width: 100%;
            padding: 12px;
            background: #667eea;
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
            font-weight: bold;
        }
        button:hover { background: #764ba2; }
        .link { text-align: center; margin-top: 20px; }
        .link a { color: #667eea; cursor: pointer; text-decoration: underline; }
        .message {
            padding: 10px;
            margin-bottom: 20px;
            border-radius: 8px;
            display: none;
        }
        .message.success { background: #d4edda; color: #155724; display: block; }
        .message.error { background: #f8d7da; color: #721c24; display: block; }
        .balance-box {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 30px;
        }
        .balance-amount { font-size: 48px; font-weight: bold; }
        .hidden { display: none; }
        .welcome-text { text-align: center; margin-bottom: 20px; font-size: 18px; }
        .logout-btn { background: #dc3545; margin-top: 20px; }
        .action-buttons { display: flex; gap: 10px; margin: 20px 0; }
        .action-buttons button { flex: 1; }
        .history-title { font-size: 20px; margin-bottom: 15px; color: #667eea; }
        .transaction-list { max-height: 300px; overflow-y: auto; }
        .transaction-item {
            padding: 12px;
            border-bottom: 1px solid #eee;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .transaction-item.deposit { border-left: 4px solid #28a745; }
        .transaction-item.withdraw { border-left: 4px solid #dc3545; }
        .transaction-info { flex: 1; }
        .transaction-type { font-weight: bold; }
        .transaction-type.deposit { color: #28a745; }
        .transaction-type.withdraw { color: #dc3545; }
        .transaction-amount { font-size: 18px; font-weight: bold; }
        .transaction-amount.deposit { color: #28a745; }
        .transaction-amount.withdraw { color: #dc3545; }
        .transaction-date { font-size: 12px; color: #999; margin-top: 5px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <h1>💰 Digital Wallet</h1>
            <div class="subtitle">Secure Money Management</div>
            
            <div id="message" class="message"></div>
            
            <div id="loginSection">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="loginEmail" placeholder="Enter your email">
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="loginPassword" placeholder="Enter your password">
                </div>
                <button onclick="login()">Login</button>
                <div class="link">
                    <a onclick="showRegister()">Don't have an account? Register</a>
                </div>
            </div>
            
            <div id="registerSection" class="hidden">
                <div class="form-group">
                    <label>Name</label>
                    <input type="text" id="regName" placeholder="Enter your name">
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="regEmail" placeholder="Enter your email">
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="regPassword" placeholder="Create a password">
                </div>
                <button onclick="register()">Register</button>
                <div class="link">
                    <a onclick="showLogin()">Already have an account? Login</a>
                </div>
            </div>
            
            <div id="walletSection" class="hidden">
                <div class="welcome-text">
                    Welcome, <strong id="userName"></strong>!
                </div>
                <div class="balance-box">
                    <div class="balance-amount">$<span id="balance">0.00</span></div>
                </div>
                <div class="form-group">
                    <label>Amount ($)</label>
                    <input type="number" id="amount" placeholder="Enter amount">
                </div>
                <div class="action-buttons">
                    <button onclick="deposit()" style="background:#28a745;">➕ Deposit</button>
                    <button onclick="withdraw()" style="background:#dc3545;">➖ Withdraw</button>
                </div>
                
                <div class="history-title">📜 Transaction History</div>
                <div id="transactionList" class="transaction-list">
                    <p style="text-align:center; color:#999;">No transactions yet</p>
                </div>
                
                <button class="logout-btn" onclick="logout()">🚪 Logout</button>
            </div>
        </div>
    </div>
    
    <script>
        let currentUser = null;
        
        function showMessage(msg, type) {
            const msgDiv = document.getElementById('message');
            msgDiv.textContent = msg;
            msgDiv.className = 'message ' + type;
            setTimeout(() => {
                msgDiv.style.display = 'none';
            }, 3000);
        }
        
        function showRegister() {
            document.getElementById('loginSection').classList.add('hidden');
            document.getElementById('registerSection').classList.remove('hidden');
        }
        
        function showLogin() {
            document.getElementById('registerSection').classList.add('hidden');
            document.getElementById('loginSection').classList.remove('hidden');
        }
        
        async function register() {
            const name = document.getElementById('regName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            
            if (!name || !email || !password) {
                showMessage('Please fill all fields', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                const data = await response.json();
                
                if (data.success) {
                    showMessage('Registration successful! Please login.', 'success');
                    setTimeout(() => {
                        showLogin();
                        document.getElementById('regName').value = '';
                        document.getElementById('regEmail').value = '';
                        document.getElementById('regPassword').value = '';
                    }, 2000);
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error connecting to server', 'error');
            }
        }
        
        async function login() {
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            if (!email || !password) {
                showMessage('Please enter email and password', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await response.json();
                
                if (data.success) {
                    currentUser = data.user;
                    document.getElementById('userName').textContent = currentUser.name;
                    document.getElementById('balance').textContent = currentUser.balance;
                    document.getElementById('loginSection').classList.add('hidden');
                    document.getElementById('walletSection').classList.remove('hidden');
                    loadTransactions();
                    showMessage('Login successful!', 'success');
                } else {
                    showMessage('Invalid email or password', 'error');
                }
            } catch (error) {
                showMessage('Cannot connect to server.', 'error');
            }
        }
        
        async function loadTransactions() {
            const response = await fetch('/api/transactions/' + currentUser.email);
            const data = await response.json();
            
            const transactionList = document.getElementById('transactionList');
            if (data.transactions && data.transactions.length > 0) {
                let html = '';
                for (let i = 0; i < data.transactions.length; i++) {
                    const t = data.transactions[i];
                    html += '<div class="transaction-item ' + t.type + '">';
                    html += '<div class="transaction-info">';
                    html += '<div class="transaction-type ' + t.type + '">';
                    html += (t.type === 'deposit' ? '💰 DEPOSIT' : '💸 WITHDRAW');
                    html += '</div>';
                    html += '<div class="transaction-date">' + new Date(t.date).toLocaleString() + '</div>';
                    html += '<div style="font-size:12px; color:#666;">' + (t.description || '') + '</div>';
                    html += '</div>';
                    html += '<div class="transaction-amount ' + t.type + '">';
                    html += (t.type === 'deposit' ? '+' : '-') + '$' + t.amount;
                    html += '</div></div>';
                }
                transactionList.innerHTML = html;
            } else {
                transactionList.innerHTML = '<p style="text-align:center; color:#999;">No transactions yet</p>';
            }
        }
        
        async function deposit() {
            const amount = parseFloat(document.getElementById('amount').value);
            
            if (!amount || amount <= 0) {
                showMessage('Please enter a valid amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/deposit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: currentUser.email, amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('amount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing deposit', 'error');
            }
        }
        
        async function withdraw() {
            const amount = parseFloat(document.getElementById('amount').value);
            
            if (!amount || amount <= 0) {
                showMessage('Please enter a valid amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/withdraw', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: currentUser.email, amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('amount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing withdrawal', 'error');
            }
        }
        
        function logout() {
            currentUser = null;
            document.getElementById('walletSection').classList.add('hidden');
            document.getElementById('loginSection').classList.remove('hidden');
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';
            showMessage('Logged out successfully', 'success');
        }
    </script>
</body>
</html>
    `);
});

// API Endpoints
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;
    console.log('Register:', email);
    
    if (users.find(u => u.email === email)) {
        return res.json({ success: false, message: 'User already exists!' });
    }
    
    users.push({ id: nextId++, name, email, password, balance: 0 });
    res.json({ success: true, message: 'Registration successful!' });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    console.log('Login:', email);
    
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.json({ success: false, message: 'Invalid credentials!' });
    }
    
    res.json({ 
        success: true, 
        user: { name: user.name, email: user.email, balance: user.balance }
    });
});

app.post('/api/deposit', (req, res) => {
    const { email, amount } = req.body;
    console.log('Deposit:', email, amount);
    
    const user = users.find(u => u.email === email);
    if (!user) return res.json({ success: false, message: 'User not found!' });
    
    const oldBalance = user.balance;
    user.balance += amount;
    
    transactions.push({
        id: nextTransactionId++,
        email: email,
        type: 'deposit',
        amount: amount,
        oldBalance: oldBalance,
        newBalance: user.balance,
        date: new Date().toISOString(),
        description: 'Deposited $' + amount
    });
    
    res.json({ success: true, message: 'Deposited $' + amount + '!', newBalance: user.balance });
});

app.post('/api/withdraw', (req, res) => {
    const { email, amount } = req.body;
    console.log('Withdraw:', email, amount);
    
    const user = users.find(u => u.email === email);
    if (!user) return res.json({ success: false, message: 'User not found!' });
    if (user.balance < amount) return res.json({ success: false, message: 'Insufficient balance!' });
    
    const oldBalance = user.balance;
    user.balance -= amount;
    
    transactions.push({
        id: nextTransactionId++,
        email: email,
        type: 'withdraw',
        amount: amount,
        oldBalance: oldBalance,
        newBalance: user.balance,
        date: new Date().toISOString(),
        description: 'Withdrew $' + amount
    });
    
    res.json({ success: true, message: 'Withdrew $' + amount + '!', newBalance: user.balance });
});

app.get('/api/transactions/:email', (req, res) => {
    const userTransactions = transactions.filter(t => t.email === req.params.email);
    res.json({ transactions: userTransactions });
});

app.get('/api/users', (req, res) => {
    res.json({ users: users.map(u => ({ name: u.name, email: u.email, balance: u.balance })) });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log('\\n========================================');
    console.log('✅ WALLET WITH TRANSACTION HISTORY!');
    console.log('========================================');
    console.log('🌐 Open: http://localhost:' + PORT);
    console.log('========================================\\n');
});
