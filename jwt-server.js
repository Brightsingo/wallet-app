const jwt = require('jsonwebtoken');
const SECRET_KEY = 'your-super-secret-key-change-this';

// Generate token on login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    
    if (user && await bcrypt.compare(password, user.password)) {
        // Create JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            SECRET_KEY,
            { expiresIn: '24h' }
        );
        
        res.json({ 
            success: true, 
            token: token,  // Send token to client
            user: { name: user.name, email: user.email, balance: user.balance }
        });
    }
});

// Middleware to verify token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access denied' });
    }
    
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
}

// Protect routes with authentication
app.post('/api/deposit', authenticateToken, async (req, res) => {
    // Only authenticated users can deposit
});
