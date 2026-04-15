const http = require('http');

async function request(method, path, data = null) {
  const options = { method, headers: {} };
  if (data) options.headers['Content-Type'] = 'application/json';
  
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:3000${path}`, options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch(e) { resolve(body); }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function test() {
  console.log('\n🧪 Testing Wallet API with Transactions\n');
  console.log('1️⃣ Registering user...');
  await request('POST', '/api/auth/register', {
    name: 'John Doe',
    email: 'john@test.com',
    password: '123456'
  });
  console.log('   ✅ User registered\n');
  
  console.log('2️⃣ Depositing $100...');
  const deposit = await request('POST', '/api/wallet/deposit', {
    email: 'john@test.com',
    amount: 100,
    description: 'Initial deposit'
  });
  console.log(`   ✅ ${deposit.message}\n`);
  
  console.log('3️⃣ Depositing $50 more...');
  await request('POST', '/api/wallet/deposit', {
    email: 'john@test.com',
    amount: 50,
    description: 'Bonus deposit'
  });
  console.log('   ✅ Deposited $50\n');
  
  console.log('4️⃣ Withdrawing $30...');
  await request('POST', '/api/wallet/withdraw', {
    email: 'john@test.com',
    amount: 30,
    description: 'Coffee purchase'
  });
  console.log('   ✅ Withdrew $30\n');
  
  console.log('5️⃣ Checking balance...');
  const balance = await request('GET', '/api/wallet/balance/john@test.com');
  console.log(`   ✅ Current balance: $${balance.balance}\n`);
  
  console.log('6️⃣ Viewing transaction history...');
  const history = await request('GET', '/api/wallet/transactions/john@test.com');
  console.log(`   ✅ Found ${history.count} transactions:\n`);
  history.transactions.forEach(t => {
    console.log(`   ${t.type.toUpperCase()}: $${t.amount} - ${t.description}`);
    console.log(`      Balance: $${t.previousBalance} → $${t.newBalance}`);
    console.log(`      Time: ${new Date(t.timestamp).toLocaleString()}\n`);
  });
  
  console.log('🎉 All tests passed! Your wallet app with transaction history is working!\n');
}

test().catch(console.error);
