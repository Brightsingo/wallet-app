const express = require('express');
const {
  getBalance,
  deposit,
  withdraw,
  getTransactionHistory,
  getTransactionById
} = require('../controllers/walletController');
const { protect } = require('../middleware/auth');
const { validateDeposit, validateWithdraw } = require('../utils/validation');

const router = express.Router();

router.use(protect);

router.get('/balance', getBalance);
router.post('/deposit', validateDeposit, deposit);
router.post('/withdraw', validateWithdraw, withdraw);
router.get('/transactions', getTransactionHistory);
router.get('/transactions/:id', getTransactionById);

module.exports = router;