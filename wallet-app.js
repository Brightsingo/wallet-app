const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(express.json());

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  balance: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Transaction Schema
const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['deposit', 'withdrawal'], required: true },
  amount: { type: Number, required: true },
  previousBalance: { type: Number, required: true },
  newBalance: { type: Number, required: true },
  description: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);

// Connect to MongoDB
console.log('🔄 Connecting to MongoDB...');
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected successfully!'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('\n💡 Troubleshooting tips:');
    console.log('1. Check if username is "Wallet" (capital W?)');
    console.log('2. Check if password "Bright1206" is correct');
    console.log('3. Make sure Network Access has 0.0.0.0/0');
  });

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Wallet API is running with MongoDB', timestamp: new Date() });
});

// Register endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      balance: 0
    });
    
    // Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        balance: user.balance
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    // Check password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    
    // Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        balance: user.balance
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Deposit endpoint
app.post('/api/wallet/deposit', async (req, res) => {
  try {
    const { email, amount, description } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Amount must be greater than 0' });
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const previousBalance = user.balance;
    user.balance += amount;
    await user.save();
    
    // Create transaction record
    await Transaction.create({
      user: user._id,
      type: 'deposit',
      amount: amount,
      previousBalance: previousBalance,
      newBalance: user.balance,
      description: description || 'Deposit to wallet'
    });
    
    res.json({
      success: true,
      message: `Successfully deposited $${amount}`,
      data: {
        previousBalance: previousBalance,
        amount: amount,
        newBalance: user.balance
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Withdraw endpoint
app.post('/api/wallet/withdraw', async (req, res) => {
  try {
    const { email, amount, description } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Amount must be greater than 0' });
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    if (user.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }
    
    const previousBalance = user.balance;
    user.balance -= amount;
    await user.save();
    
    // Create transaction record
    await Transaction.create({
      user: user._id,
      type: 'withdrawal',
      amount: amount,
      previousBalance: previousBalance,
      newBalance: user.balance,
      description: description || 'Withdrawal from wallet'
    });
    
    res.json({
      success: true,
      message: `Successfully withdrew $${amount}`,
      data: {
        previousBalance: previousBalance,
        amount: amount,
        newBalance: user.balance
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get balance
app.get('/api/wallet/balance/:email', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    res.json({
      success: true,
      balance: user.balance,
      currency: 'USD'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get transaction history
app.get('/api/wallet/transactions/:email', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const transactions = await Transaction.find({ user: user._id }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: transactions.length,
      transactions: transactions
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all users (for testing)
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password');
    res.json({
      success: true,
      count: users.length,
      users: users
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Wallet API is RUNNING with MongoDB!`);
  console.log(`📍 Server: http://localhost:${PORT}`);
  console.log(`\n📝 Available Endpoints:\n`);
  console.log(`🔹 Health Check:`);
  console.log(`   GET  http://localhost:${PORT}/health\n`);
  console.log(`🔹 Authentication:`);
  console.log(`   POST http://localhost:${PORT}/api/auth/register`);
  console.log(`   POST http://localhost:${PORT}/api/auth/login\n`);
  console.log(`🔹 Wallet Operations:`);
  console.log(`   POST http://localhost:${PORT}/api/wallet/deposit`);
  console.log(`   POST http://localhost:${PORT}/api/wallet/withdraw`);
  console.log(`   GET  http://localhost:${PORT}/api/wallet/balance/:email`);
  console.log(`   GET  http://localhost:${PORT}/api/wallet/transactions/:email\n`);
  console.log(`🔹 Users (testing):`);
  console.log(`   GET  http://localhost:${PORT}/api/users\n`);
});
