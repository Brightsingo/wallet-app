const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const dotenv = require('dotenv');

dotenv.config();
const app = express();

// Security middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/wallet_app', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('MongoDB error:', err));

// Schemas
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0 },
    isAdmin: { type: Boolean, default: false },
    emailNotifications: { type: Boolean, default: true },
    qrCode: { type: String },
    categories: [{
        name: String,
        budget: Number,
        spent: Number
    }],
    createdAt: { type: Date, default: Date.now }
});

const TransactionSchema = new mongoose.Schema({
    fromEmail: String,
    toEmail: String,
    type: String,
    amount: Number,
    oldBalance: Number,
    newBalance: Number,
    category: String,
    description: String,
    date: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-password'
    }
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key';

// Middleware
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

// Email notification function
async function sendEmailNotification(to, subject, html) {
    if (!process.env.EMAIL_USER) {
        console.log('Email not configured. Skipping notification to:', to);
        return;
    }
    
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: to,
            subject: subject,
            html: html
        });
        console.log('Email sent to:', to);
    } catch (error) {
        console.error('Email error:', error);
    }
}

// Serve HTML
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>Ultimate Digital Wallet</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container { max-width: 1400px; margin: 50px auto; }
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
            grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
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
        .qr-container {
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 10px;
            margin-top: 20px;
        }
        .qr-code {
            margin: 20px auto;
            display: inline-block;
        }
        .category-badge {
            background: #e9ecef;
            padding: 5px 10px;
            border-radius: 5px;
            font-size: 12px;
            margin: 5px;
            display: inline-block;
        }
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
        .category-section {
            margin-top: 20px;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 10px;
        }
        @media (max-width: 768px) {
            .grid { grid-template-columns: 1fr; }
            .balance-amount { font-size: 32px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <h1>💰 Ultimate Digital Wallet</h1>
            <div class="subtitle">Secure • Fast • Smart</div>
            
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
                        <select id="depositCategory">
                            <option value="income">Income</option>
                            <option value="gift">Gift</option>
                            <option value="refund">Refund</option>
                            <option value="other">Other</option>
                        </select>
                        <button onclick="deposit()" style="background:#28a745;">Deposit</button>
                    </div>
                    <div>
                        <h3>Withdraw Money</h3>
                        <input type="number" id="withdrawAmount" placeholder="Amount">
                        <select id="withdrawCategory">
                            <option value="food">Food</option>
                            <option value="transport">Transport</option>
                            <option value="entertainment">Entertainment</option>
                            <option value="bills">Bills</option>
                            <option value="shopping">Shopping</option>
                            <option value="other">Other</option>
                        </select>
                        <button onclick="withdraw()" style="background:#dc3545;">Withdraw</button>
                    </div>
                    <div>
                        <h3>Transfer Money</h3>
                        <input type="email" id="transferEmail" placeholder="Recipient Email">
                        <input type="number" id="transferAmount" placeholder="Amount">
                        <button onclick="transfer()" style="background:#17a2b8;">Transfer</button>
                    </div>
                    <div>
                        <h3>QR Code Payment</h3>
                        <div id="qrCodeDisplay" class="qr-container">
                            <button onclick="generateQRCode()">Generate My QR Code</button>
                            <div id="qrCodeImage" class="qr-code"></div>
                        </div>
                        <input type="text" id="qrData" placeholder="Scan QR Data">
                        <button onclick="payWithQR()" style="background:#ffc107; color:#333;">Pay with QR</button>
                    </div>
                </div>
                
                <div class="category-section">
                    <h3>📊 Spending Categories</h3>
                    <div id="categoryStats"></div>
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
                    <button onclick="downloadReport()" style="background:#28a745; margin-top:10px;">Download Report</button>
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
                    loadCategoryStats();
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
                    if (t.category) html += '<span class="category-badge">' + t.category + '</span>';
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
        
        async function loadCategoryStats() {
            const response = await fetch('/api/categories/' + currentUser.email, {
                headers: { 'Authorization': 'Bearer ' + authToken }
            });
            const data = await response.json();
            
            const categoryStats = document.getElementById('categoryStats');
            if (data.stats) {
                let html = '<div class="grid">';
                for (let [category, amount] of Object.entries(data.stats)) {
                    html += '<div style="background:white; padding:15px; border-radius:10px;">';
                    html += '<strong>' + category.toUpperCase() + '</strong><br>';
                    html += 'Spent: $' + amount.toFixed(2);
                    html += '</div>';
                }
                html += '</div>';
                categoryStats.innerHTML = html;
            }
        }
        
        async function deposit() {
            const amount = parseFloat(document.getElementById('depositAmount').value);
            const category = document.getElementById('depositCategory').value;
            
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
                    body: JSON.stringify({ amount, category })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('depositAmount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                    loadCategoryStats();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing deposit', 'error');
            }
        }
        
        async function withdraw() {
            const amount = parseFloat(document.getElementById('withdrawAmount').value);
            const category = document.getElementById('withdrawCategory').value;
            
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
                    body: JSON.stringify({ amount, category })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    document.getElementById('withdrawAmount').value = '';
                    showMessage(data.message, 'success');
                    loadTransactions();
                    loadCategoryStats();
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
        
        async function generateQRCode() {
            const response = await fetch('/api/generate-qr/' + currentUser.email, {
                headers: { 'Authorization': 'Bearer ' + authToken }
            });
            const data = await response.json();
            
            const qrDiv = document.getElementById('qrCodeImage');
            qrDiv.innerHTML = '<img src="' + data.qrCode + '" style="max-width:200px;"><br>' +
                              '<small>Scan to pay: ' + currentUser.email + '</small>';
        }
        
        async function payWithQR() {
            const qrData = document.getElementById('qrData').value;
            const amount = parseFloat(prompt('Enter amount to pay:'));
            
            if (!qrData || !amount) {
                showMessage('Invalid QR data or amount', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/qr-pay', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ qrData, amount })
                });
                const data = await response.json();
                
                if (data.success) {
                    document.getElementById('balance').textContent = data.newBalance;
                    showMessage(data.message, 'success');
                    loadTransactions();
                } else {
                    showMessage(data.message, 'error');
                }
            } catch (error) {
                showMessage('Error processing QR payment', 'error');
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
        
        function downloadReport() {
            window.location.href = '/api/admin/report';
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
        
        // Check for saved token
        const savedToken = localStorage.getItem('token');
        if (savedToken) {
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
        
        // Send welcome email
        await sendEmailNotification(email, 'Welcome to Digital Wallet!', `
            <h2>Welcome ${name}!</h2>
            <p>Your account has been successfully created.</p>
            <p>Start managing your money today!</p>
        `);
        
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
        const { amount, category } = req.body;
        const user = await User.findOne({ email: req.user.email });
        
        if (!user) return res.json({ success: false, message: 'User not found!' });
        
        const oldBalance = user.balance;
        user.balance += amount;
        await user.save();
        
        const transaction = new Transaction({
            fromEmail: user.email,
            type: 'deposit',
            amount: amount,
            category: category,
            oldBalance: oldBalance,
            newBalance: user.balance,
            description: 'Deposited $' + amount
        });
        await transaction.save();
        
        // Send notification email
        if (user.emailNotifications) {
            await sendEmailNotification(user.email, 'Deposit Confirmation', `
                <h2>Deposit Successful!</h2>
                <p>Amount: $${amount}</p>
                <p>New Balance: $${user.balance}</p>
                <p>Date: ${new Date().toLocaleString()}</p>
            `);
        }
        
        res.json({ success: true, message: 'Deposited $' + amount + '!', newBalance: user.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.post('/api/withdraw', authenticateToken, async (req, res) => {
    try {
        const { amount, category } = req.body;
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
            category: category,
            oldBalance: oldBalance,
            newBalance: user.balance,
            description: 'Withdrew $' + amount
        });
        await transaction.save();
        
        // Send notification email
        if (user.emailNotifications) {
            await sendEmailNotification(user.email, 'Withdrawal Confirmation', `
                <h2>Withdrawal Successful!</h2>
                <p>Amount: $${amount}</p>
                <p>New Balance: $${user.balance}</p>
                <p>Date: ${new Date().toLocaleString()}</p>
            `);
        }
        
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
        
        // Send notification emails
        if (fromUser.emailNotifications) {
            await sendEmailNotification(fromUser.email, 'Transfer Sent', `
                <h2>Transfer Sent!</h2>
                <p>Amount: $${amount}</p>
                <p>To: ${toEmail}</p>
                <p>New Balance: $${fromUser.balance}</p>
            `);
        }
        
        if (toUser.emailNotifications) {
            await sendEmailNotification(toEmail, 'Transfer Received', `
                <h2>Transfer Received!</h2>
                <p>Amount: $${amount}</p>
                <p>From: ${fromUser.email}</p>
                <p>New Balance: $${toUser.balance}</p>
            `);
        }
        
        res.json({ success: true, message: 'Transferred $' + amount + ' to ' + toEmail + '!', newBalance: fromUser.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.get('/api/generate-qr/:email', authenticateToken, async (req, res) => {
    try {
        const qrData = JSON.stringify({
            email: req.params.email,
            timestamp: Date.now()
        });
        
        const qrCode = await QRCode.toDataURL(qrData);
        res.json({ qrCode: qrCode });
    } catch (error) {
        res.json({ error: error.message });
    }
});

app.post('/api/qr-pay', authenticateToken, async (req, res) => {
    try {
        const { qrData, amount } = req.body;
        const qrInfo = JSON.parse(qrData);
        const toUser = await User.findOne({ email: qrInfo.email });
        const fromUser = await User.findOne({ email: req.user.email });
        
        if (!toUser) return res.json({ success: false, message: 'Invalid QR code!' });
        if (fromUser.balance < amount) return res.json({ success: false, message: 'Insufficient balance!' });
        
        fromUser.balance -= amount;
        toUser.balance += amount;
        await fromUser.save();
        await toUser.save();
        
        res.json({ success: true, message: 'Payment of $' + amount + ' sent!', newBalance: fromUser.balance });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

app.get('/api/categories/:email', authenticateToken, async (req, res) => {
    const transactions = await Transaction.find({
        fromEmail: req.params.email,
        type: 'withdraw'
    });
    
    const stats = {};
    transactions.forEach(t => {
        if (t.category) {
            stats[t.category] = (stats[t.category] || 0) + t.amount;
        }
    });
    
    res.json({ stats: stats });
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

app.get('/api/admin/report', authenticateToken, async (req, res) => {
    const user = await User.findOne({ email: req.user.email });
    if (!user.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const users = await User.find({}, '-password');
    const transactions = await Transaction.find().sort({ date: -1 });
    
    let html = '<html><head><title>Wallet Report</title></head><body>';
    html += '<h1>Wallet System Report</h1>';
    html += '<h2>Users (' + users.length + ')</h2><ul>';
    users.forEach(u => {
        html += '<li>' + u.name + ' - ' + u.email + ' - $' + u.balance + '</li>';
    });
    html += '</ul><h2>Recent Transactions</h2><ul>';
    transactions.slice(0, 50).forEach(t => {
        html += '<li>' + t.type + ' - $' + t.amount + ' - ' + new Date(t.date).toLocaleString() + '</li>';
    });
    html += '</ul></body></html>';
    
    res.send(html);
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

const PORT = process.env.PORT || 3000;
mongoose.connection.once('open', async () => {
    await createAdminUser();
    app.listen(PORT, () => {
        console.log('\n========================================');
        console.log('🚀 ULTIMATE WALLET SYSTEM READY!');
        console.log('========================================');
        console.log('📍 Local: http://localhost:' + PORT);
        console.log('========================================\n');
        console.log('👑 Admin Login:');
        console.log('   Email: admin@wallet.com');
        console.log('   Password: admin123\n');
        console.log('✨ Features Available:');
        console.log('   ✅ Email Notifications');
        console.log('   ✅ QR Code Payments');
        console.log('   ✅ Spending Categories');
        console.log('   ✅ Admin Dashboard');
        console.log('   ✅ Transaction Reports');
        console.log('   ✅ Money Transfers\n');
    });
});
