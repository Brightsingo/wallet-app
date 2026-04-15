# Create a simple test file
$testContent = @"
const express = require('express');
const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
  res.json({ message: 'Wallet API is working!' });
});

app.listen(PORT, () => {
  console.log(`Test server running on http://localhost:${PORT}`);
});
"@
$testContent | Out-File -FilePath "test.js" -Encoding UTF8

# Run the test
node test.js