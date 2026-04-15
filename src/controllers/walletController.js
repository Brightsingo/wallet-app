const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { validationResult } = require('express-validator');

const getBalance = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      balance: user.balance,
      currency: 'USD'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

const deposit = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { amount, description } = req.body;

  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const previousBalance = user.balance;
    const newBalance = previousBalance + amount;

    user.balance = newBalance;
    await user.save();

    const transaction = await Transaction.create({
      user: user._id,
      type: 'deposit',
      amount: amount,
      previousBalance: previousBalance,
      newBalance: newBalance,
      description: description || 'Deposit to wallet',
      status: 'completed'
    });

    res.status(200).json({
      success: true,
      message: `Successfully deposited $${amount}`,
      data: {
        previousBalance,
        amount,
        newBalance,
        transaction: {
          id: transaction._id,
          type: transaction.type,
          amount: transaction.amount,
          date: transaction.createdAt,
          description: transaction.description
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

const withdraw = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { amount, description } = req.body;

  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const previousBalance = user.balance;

    if (previousBalance < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance'
      });
    }

    const newBalance = previousBalance - amount;

    user.balance = newBalance;
    await user.save();

    const transaction = await Transaction.create({
      user: user._id,
      type: 'withdrawal',
      amount: amount,
      previousBalance: previousBalance,
      newBalance: newBalance,
      description: description || 'Withdrawal from wallet',
      status: 'completed'
    });

    res.status(200).json({
      success: true,
      message: `Successfully withdrew $${amount}`,
      data: {
        previousBalance,
        amount,
        newBalance,
        transaction: {
          id: transaction._id,
          type: transaction.type,
          amount: transaction.amount,
          date: transaction.createdAt,
          description: transaction.description
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

const getTransactionHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const transactions = await Transaction.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(startIndex);

    const total = await Transaction.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    if (transaction.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to view this transaction'
      });
    }

    res.status(200).json({
      success: true,
      data: transaction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

module.exports = {
  getBalance,
  deposit,
  withdraw,
  getTransactionHistory,
  getTransactionById
};