const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const l of lines) {
    const i = l.indexOf('=');
    if (i > 0) process.env[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
}

const https = require('https');

async function testRestApi() {
  const apiKey = process.env.GEMINI_API_KEY || (process.env.GEMINI_API_KEYS ? process.env.GEMINI_API_KEYS.split(',')[0] : null);
  if (!apiKey) {
    console.log("REST TEST BLOCKED: No API key.");
    return;
  }

  const data = JSON.stringify({
    contents: [{
      parts: [{ text: "Hello, test connection." }]
    }]
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  const req = https.request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      console.log(`REST Response Status: ${res.statusCode}`);
      console.log(`REST Response Body:`, body.slice(0, 300));
    });
  });

  req.on('error', (e) => {
    console.error(`REST Request Error:`, e.message);
  });

  req.write(data);
  req.end();
}

testRestApi();
