const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');
let rawEnv = "";
if (fs.existsSync(envPath)) {
  rawEnv = fs.readFileSync(envPath, 'utf8');
}

console.log("=== RAW .ENV INSPECTION ===");
const lines = rawEnv.split(/\r?\n/);
let foundKeysLine = "";
for (const l of lines) {
  if (l.startsWith("GEMINI_API_KEYS")) {
    foundKeysLine = l;
    break;
  }
}

console.log("Found line:", foundKeysLine ? foundKeysLine.slice(0, 30) + "..." : "None");
const parts = foundKeysLine ? foundKeysLine.split('=') : [];
const value = parts.slice(1).join('=');
const splitKeys = value ? value.split(',').map(k => k.trim().replace(/^["']|["']$/g, '')).filter(Boolean) : [];
console.log(`Parsed count from split: ${splitKeys.length}`);
