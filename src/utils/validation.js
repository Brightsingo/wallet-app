const { body } = require('express-validator');

const validateRegister = [
  body('name')
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const validateLogin = [
  body('email')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
];

const validateDeposit = [
  body('amount')
    .isFloat({ min: 0.01 }).withMessage('Amount must be at least 0.01')
    .toFloat(),
  body('description')
    .optional()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters')
];

const validateWithdraw = [
  body('amount')
    .isFloat({ min: 0.01 }).withMessage('Amount must be at least 0.01')
    .toFloat(),
  body('description')
    .optional()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters')
];

module.exports = {
  validateRegister,
  validateLogin,
  validateDeposit,
  validateWithdraw
};