const http = require('http');

async function test() {
  console.log('Testing server...');
  
  try {
    const req = http.get('http://localhost:3000/health', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('✅ Server is running!');
        console.log('Response:', data);
        console.log('\n🌐 Open http://localhost:3000 in your browser');
      });
    });
    
    req.on('error', () => {
      console.log('❌ Server is not running. Start it with: node app-with-web.js');
    });
  } catch (error) {
    console.log('❌ Server is not running');
  }
}

test();
