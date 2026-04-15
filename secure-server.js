const express = require('express');
const bcrypt = require('bcryptjs');
const app = express();
app.use(express.json());

const users = [];
const transactions = [];
let nextId = 1;
let nextTransactionId = 1;

// Hash passwords when registering
app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    if (users.find(u => u.email === email)) {
        return res.json({ success: false, message: 'User already exists!' });
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    users.push({ 
        id: nextId++, 
        name, 
        email, 
        password: hashedPassword,  // Store hashed password
        balance: 0 
    });
    
    res.json({ success: true, message: 'Registration successful!' });
});

// Compare hashed password when logging in
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user) {
        return res.json({ success: false, message: 'Invalid credentials!' });
    }
    
    // Compare entered password with stored hash
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
        return res.json({ success: false, message: 'Invalid credentials!' });
    }
    
    res.json({ 
        success: true, 
        user: { name: user.name, email: user.email, balance: user.balance }
    });
});

// ... rest of the endpoints remain the same
console.log('✅ Password encryption enabled! Passwords are now secure.');
