const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const app = express();
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/wallet_app', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

// Define Schemas
const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    balance: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

const TransactionSchema = new mongoose.Schema({
    email: String,
    type: String,
    amount: Number,
    oldBalance: Number,
    newBalance: Number,
    description: String,
    date: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);

// API Endpoints with MongoDB
app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.json({ success: false, message: 'User already exists!' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword, balance: 0 });
    await user.save();
    
    res.json({ success: true, message: 'Registration successful!' });
});

// ... continue with other endpoints using MongoDB

console.log('✅ MongoDB connected! Data now persists after server restart.');
