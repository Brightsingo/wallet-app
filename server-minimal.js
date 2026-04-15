const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

app.post('/api/auth/register', (req, res) => {
  res.json({ message: 'Register endpoint - database not connected' });
});

app.post('/api/auth/login', (req, res) => {
  res.json({ message: 'Login endpoint - database not connected' });
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log('\n📝 Test these endpoints:');
  console.log(`   GET  http://localhost:3000/health`);
  console.log(`   POST http://localhost:3000/api/auth/register`);
  console.log(`   POST http://localhost:3000/api/auth/login`);
});
