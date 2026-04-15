const express = require('express');
const dotenv = require('dotenv');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

const auth = require('./routes/authRoutes');
const wallet = require('./routes/walletRoutes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', auth);
app.use('/api/wallet', wallet);

app.use(errorHandler);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Wallet API is running' });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

module.exports = app;