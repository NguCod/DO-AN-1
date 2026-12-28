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

function parseApiKeys() {
  const keysEnv = process.env.GEMINI_API_KEYS;
  const singleKey = process.env.GEMINI_API_KEY;
  if (keysEnv && keysEnv.trim()) {
    return keysEnv.split(',').map(k => k.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  }
  if (singleKey && singleKey.trim()) {
    return [singleKey.trim().replace(/^["']|["']$/g, '')];
  }
  return [];
}

const keys = parseApiKeys();
console.log(`Total loaded API keys from GEMINI_API_KEYS: ${keys.length}`);

async function testKeyWithModel(apiKey, modelName, keyIndex) {
  return new Promise((resolve) => {
    const data = JSON.stringify({
      contents: [{ parts: [{ text: "Hello" }] }]
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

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
        resolve({
          statusCode: res.statusCode,
          bodySnippet: body.slice(0, 150)
        });
      });
    });

    req.on('error', (e) => {
      resolve({
        statusCode: 0,
        bodySnippet: e.message
      });
    });

    req.write(data);
    req.end();
  });
}

async function auditAllKeys() {
  console.log("\n| Key | Loaded | Gemini 3.5 Flash Lite | Gemini 3.6 Flash | Result Status |");
  console.log("|---|---|---|---|---|");

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const keyLabel = `Key ${i + 1}`;
    const loadedMark = "Yes";

    const res35 = await testKeyWithModel(k, 'gemini-3.5-flash-lite', i);
    const res36 = await testKeyWithModel(k, 'gemini-3.6-flash', i);

    const status35 = res35.statusCode;
    const status36 = res36.statusCode;

    const overall = (status35 === 200 || status36 === 200) ? "SUCCESS" : `Failed (${status35}/${status36})`;
    console.log(`| ${keyLabel} | ${loadedMark} | HTTP ${status35} | HTTP ${status36} | ${overall} |`);
  }
}

auditAllKeys();
