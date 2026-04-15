const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const session = require('express-session');
const dotenv = require('dotenv');
const app = express();

dotenv.config();
app.use(express.json());
app.use(session({
    secret: 'your-secret-key',
    resave: false,
    saveUninitialized: true
}));

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/wallet_app', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('MongoDB connection error:', err));

// Schemas
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0 },
    isAdmin: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

const TransactionSchema = new mongoose.Schema({
    fromEmail: String,
    toEmail: String,
    type: String,
    amount: Number,
    oldBalance: Number,
    newBalance: Number,
    description: String,
    date: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-this';

// Middleware to verify token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access denied' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

// Serve HTML
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>Advanced Digital Wallet</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container { max-width: 1200px; margin: 50px auto; }
        .card {
            background: white;
            border-radius: 15px;
            padding: 30px;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        h1 { text-align: center; color: #667eea; margin-bottom: 10px; }
        .subtitle { text-align: center; color: #666; margin-bottom: 30px; }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 20px;
        }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 8px; font-weight: bold; color: #333; }
        input, select {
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
        .transaction-list { max-height: 400px; overflow-y: auto; }
        .transaction-item {
            padding: 12px;
            border-bottom: 1px solid #eee;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .transaction-item.deposit { border-left: 4px solid #28a745; }
        .transaction-item.withdraw { border-left: 4px solid #dc3545; }
        .transaction-item.transfer { border-left: 4px solid #17a2b8; }
        .admin-section {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            margin-top: 20px;
        }
        .user-list {
            max-height: 300px;
            overflow-y: auto;
        }
        .user-item {
            padding: 10px;
            border-bottom: 1px solid #dee2e6;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .admin-badge {
            background: #28a745;
            color: white;
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <h1>💰 Advanced Digital Wallet</h1>
            <div class="subtitle">Secure • Fast • Reliable</div>
            
            <div id="message" class="message"></div>
            
            <!-- Login Section -->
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
            
            <!-- Register Section -->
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
            
            <!-- Wallet Dashboard -->
            <div id="walletSection" class="hidden">
                <div class="welcome-text">
                    Welcome, <strong id="userName"></strong>!
                    <span id="adminBadge" style="display:none;" class="admin-badge">Admin</span>
                </div>
                <div class="balance-box">
                    <div class="balance-amount">$<span id="balance">0.00</span></div>
                </div>
                
                <div class="grid">
                    <div>
                        <h3>Deposit Money</h3>
                        <input type="number" id="depositAmount" placeholder="Amount">
                        <button onclick="deposit()" style="background:#28a745;">Deposit</button>
                    </div>
                    <div>
                        <h3>Withdraw Money</h3>
                        <input type="number" id="withdrawAmount" placeholder="Amount">
                        <button onclick="withdraw()" style="background:#dc3545;">Withdraw</button>
                    </div>
                    <div>
                        <h3>Transfer Money</h3>
                        <input type="email" id="transferEmail" placeholder="Recipient Email">
                        <input type="number" id="transferAmount" placeholder="Amount">
                        <button onclick="transfer()" style="background:#17a2b8;">Transfer</button>
                    </div>
                </div>
                
                <div class="history-title">📜 Transaction History</div>
                <div id="transactionList" class="transaction-list">
                    <p style="text-align:center; color:#999;">No transactions yet</p>
                </div>
                
                <!-- Admin Dashboard -->
                <div id="adminDashboard" class="admin-section hidden">
                    <h3>👑 Admin Dashboard</h3>
                    <div class="user-list" id="userList"></div>
                    <button onclick="loadAdminData()" style="background:#17a2b8; margin-top:10px;">Refresh Users</button>
                </div>
                
                <button class="logout-btn" onclick="logout()">Logout</button>
            </div>
        </div>
    </div>
    
    <script>
        let currentUser = null;
        let authToken = null;
        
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
                    authToken = data.token;
                    localStorage.setItem('token', authToken);
                    
                    document.getElementById('userName').textContent = currentUser.name;
                    document.getElementById('balance').textContent = currentUser.balance;
                    
                    if (currentUser.isAdmin) {
                        document.getElementById('adminBadge').style.display = 'inline';
                        document.getElementById('adminDashboard').classList.remove('hidden');
                        loadAdminData();
                    }
                    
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
            const response = await fetch('/api/transactions/' + currentUser.email, {
                headers: { 'Authorization': 'Bearer ' + authToken }
            });
            const data = await response.json();
            
            const transactionList = document.getElementById('transactionList');
            if (data.transactions && data.transactions.length > 0) {
                let html = '';
                for (let i = 0; i < data.transactions.length; i++) {
                    const t = data.transactions[i];
                    html += '<div class="transaction-item ' + t.type + '">';
                    html += '<div class="transaction-info">';
                    html += '<div class="transaction-type ' + t.type + '">';
                    if (t.type === 'deposit') html += '💰 DEPOSIT';
                    else if (t.type === 'withdraw') html += '💸 WITHDRAW';
                    else html += '🔄 TRANSFER';
                    html += '</div>';
                    if (t.toEmail) html += '<div>To: ' + t.toEmail + '</div>';
                    if (t.fromEmail) html += '<div>From: ' + t.fromEmail + '</div>';
                    html += '<div class="transaction-date">' + new Date(t.date).toLocaleString() + '</div>';
                    html += '<div style="font-size:12px; color:#666;">' + (t.description || '') + '</div>';
                    html += '</div>';
                    html += '<div class="transaction-amount ' + t.type + '">';
                    if (t.type === 'deposit') html += '+';
                    else if (t.type === 'withdraw') html += '-';
                    html += '$' + t.amount;
                    html += '</div></div>';
                }
                transactionList.innerHTML = html;
            } else {
                transactionList.innerHTML = '<p style="text-align:center; color:#999;">No transactions yet</p>';
            }
        }
        
        async function deposit() {
            const amount = parseFloat(document.getElementById('depositAmount').value);
            
            if (!amount || amount <= 0) {
                showMessage('Please enter a valid amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/deposit', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('depositAmount').value = '';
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
            const amount = parseFloat(document.getElementById('withdrawAmount').value);
            
            if (!amount || amount <= 0) {
                showMessage('Please enter a valid amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/withdraw', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('withdrawAmount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing withdrawal', 'error');
            }
        }
        
        async function transfer() {
            const toEmail = document.getElementById('transferEmail').value;
            const amount = parseFloat(document.getElementById('transferAmount').value);
            
            if (!toEmail || !amount || amount <= 0) {
                showMessage('Please enter recipient email and valid amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/transfer', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ toEmail, amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('transferEmail').value = '';
                    document.getElementById('transferAmount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing transfer', 'error');
            }
        }
        
        async function loadAdminData() {
            const response = await fetch('/api/admin/users', {
                headers: { 'Authorization': 'Bearer ' + authToken }
            });
            const data = await response.json();
            
            const userList = document.getElementById('userList');
            if (data.users && data.users.length > 0) {
                let html = '';
                for (let i = 0; i < data.users.length; i++) {
                    const u = data.users[i];
                    html += '<div class="user-item">';
                    html += '<div><strong>' + u.name + '</strong><br>' + u.email + '</div>';
                    html += '<div>Balance: $' + u.balance + '</div>';
                    html += '</div>';
                }
                userList.innerHTML = html;
            }
        }
        
        function logout() {
            currentUser = null;
            authToken = null;
            localStorage.removeItem('token');
            document.getElementById('walletSection').classList.add('hidden');
            document.getElementById('loginSection').classList.remove('hidden');
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';
            showMessage('Logged out successfully', 'success');
        }
        
        // Check for saved token on load
        const savedToken = localStorage.getItem('token');
        if (savedToken) {
            // Auto-login with token
            fetch('/api/verify', {
                headers: { 'Authorization': 'Bearer ' + savedToken }
            }).then(res => res.json()).then(data => {
                if (data.valid) {
                    login();
                }
            });
        }
    </script>
</body>
</html>
    `);
});

// API Endpoints
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.json({ success: false, message: 'User already exists!' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashedPassword, balance: 0 });
        await user.save();
        
        res.json({ success: true, message: 'Registration successful!' });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ success: false, message: 'Invalid credentials!' });
        }
        
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.json({ success: false, message: 'Invalid credentials!' });
        }
        
        const token = jwt.sign({ userId: user._id, email: user.email, isAdmin: user.isAdmin }, JWT_SECRET, { expiresIn: '24h' });
        
        res.json({
            success: true,
            token: token,
            user: {
                name: user.name,
                email: user.email,
                balance: user.balance,
                isAdmin: user.isAdmin
            }
        });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/api/deposit', authenticateToken, async (req, res) => {
    try {
        const { amount } = req.body;
        const user = await User.findOne({ email: req.user.email });
        
        if (!user) return res.json({ success: false, message: 'User not found!' });
        
        const oldBalance = user.balance;
        user.balance += amount;
        await user.save();
        
        const transaction = new Transaction({
            fromEmail: user.email,
            type: 'deposit',
            amount: amount,
            oldBalance: oldBalance,
            newBalance: user.balance,
            description: 'Deposited $' + amount
        });
        await transaction.save();
        
        res.json({ success: true, message: 'Deposited $' + amount + '!', newBalance: user.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/api/withdraw', authenticateToken, async (req, res) => {
    try {
        const { amount } = req.body;
        const user = await User.findOne({ email: req.user.email });
        
        if (!user) return res.json({ success: false, message: 'User not found!' });
        if (user.balance < amount) return res.json({ success: false, message: 'Insufficient balance!' });
        
        const oldBalance = user.balance;
        user.balance -= amount;
        await user.save();
        
        const transaction = new Transaction({
            fromEmail: user.email,
            type: 'withdraw',
            amount: amount,
            oldBalance: oldBalance,
            newBalance: user.balance,
            description: 'Withdrew $' + amount
        });
        await transaction.save();
        
        res.json({ success: true, message: 'Withdrew $' + amount + '!', newBalance: user.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/api/transfer', authenticateToken, async (req, res) => {
    try {
        const { toEmail, amount } = req.body;
        const fromUser = await User.findOne({ email: req.user.email });
        const toUser = await User.findOne({ email: toEmail });
        
        if (!fromUser) return res.json({ success: false, message: 'Sender not found!' });
        if (!toUser) return res.json({ success: false, message: 'Recipient not found!' });
        if (fromUser.balance < amount) return res.json({ success: false, message: 'Insufficient balance!' });
        
        // Transfer money
        fromUser.balance -= amount;
        toUser.balance += amount;
        await fromUser.save();
        await toUser.save();
        
        // Record transaction
        const transaction = new Transaction({
            fromEmail: fromUser.email,
            toEmail: toEmail,
            type: 'transfer',
            amount: amount,
            oldBalance: fromUser.balance + amount,
            newBalance: fromUser.balance,
            description: 'Transferred $' + amount + ' to ' + toEmail
        });
        await transaction.save();
        
        res.json({ success: true, message: 'Transferred $' + amount + ' to ' + toEmail + '!', newBalance: fromUser.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.get('/api/transactions/:email', authenticateToken, async (req, res) => {
    const transactions = await Transaction.find({
        $or: [{ fromEmail: req.params.email }, { toEmail: req.params.email }]
    }).sort({ date: -1 });
    res.json({ transactions: transactions });
});

app.get('/api/admin/users', authenticateToken, async (req, res) => {
    const user = await User.findOne({ email: req.user.email });
    if (!user.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const users = await User.find({}, '-password');
    res.json({ users: users });
});

app.get('/api/verify', authenticateToken, async (req, res) => {
    res.json({ valid: true });
});

// Create admin user if none exists
async function createAdminUser() {
    const adminExists = await User.findOne({ email: 'admin@wallet.com' });
    if (!adminExists) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = new User({
            name: 'Admin User',
            email: 'admin@wallet.com',
            password: hashedPassword,
            balance: 0,
            isAdmin: true
        });
        await admin.save();
        console.log('✅ Admin user created: admin@wallet.com / admin123');
    }
}

const PORT = 3000;
mongoose.connection.once('open', async () => {
    await createAdminUser();
    app.listen(PORT, () => {
        console.log('\n========================================');
        console.log('✅ ADVANCED WALLET SYSTEM RUNNING!');
        console.log('========================================');
        console.log('🌐 Open: http://localhost:' + PORT);
        console.log('========================================\n');
        console.log('Admin Login:');
        console.log('   Email: admin@wallet.com');
        console.log('   Password: admin123');
        console.log('\nRegular users can register normally\n');
    });
});
