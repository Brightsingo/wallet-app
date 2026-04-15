const mongoose = require('mongoose');
require('dotenv').config();

console.log('Testing MongoDB connection...');
console.log('Connection string:', process.env.MONGODB_URI.replace(/:.+@/, ':****@'));

async function testConnection() {
  try {
    console.log('\nAttempting to connect...');
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ Connection successful!');
    console.log('Database:', mongoose.connection.name);
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n🔍 Troubleshooting:');
    console.log('1. Check if username is exactly "Wallet"');
    console.log('2. Check if password "Bright1206" is correct');
    console.log('3. Go to MongoDB Atlas → Network Access → Add 0.0.0.0/0');
    console.log('4. Wait 2 minutes after changing network settings');
  }
}

testConnection();
