const fs = require('fs');
const path = require('path');
const dotenvPath = path.join(__dirname, '.env');

// Test parseApiKeys with different environment scenarios
function parseApiKeys(env) {
  const keysEnv = env.GEMINI_API_KEYS;
  const singleKey = env.GEMINI_API_KEY;

  let rawKeys = [];

  // FIX: Check GEMINI_API_KEYS first, but if it's not set or empty, check GEMINI_API_KEY.
  // Also, if GEMINI_API_KEY itself contains comma-separated keys (common user mistake where multiple keys are placed in GEMINI_API_KEY),
  // split and parse them as multiple keys!
  const targetEnvVar = (keysEnv && typeof keysEnv === 'string' && keysEnv.trim())
    ? keysEnv
    : (singleKey && typeof singleKey === 'string' && singleKey.trim()) ? singleKey : '';

  if (targetEnvVar) {
    rawKeys = targetEnvVar.split(',');
  }

  return rawKeys
    .map(k => (typeof k === 'string' ? k.trim().replace(/^["']|["']$/g, '') : ''))
    .filter(Boolean);
}

console.log("=== COMPREHENSIVE PARSE API KEYS TESTS ===");

const tests = [
  { name: "Both empty", env: {}, expected: 0 },
  { name: "Only GEMINI_API_KEYS", env: { GEMINI_API_KEYS: "key1, key2, key3" }, expected: 3 },
  { name: "Only GEMINI_API_KEY single", env: { GEMINI_API_KEY: "single_key" }, expected: 1 },
  { name: "Only GEMINI_API_KEY comma-separated (user config quirk)", env: { GEMINI_API_KEY: "k1, k2, k3" }, expected: 3 },
  { name: "Both present (GEMINI_API_KEYS takes priority)", env: { GEMINI_API_KEYS: "pk1, pk2", GEMINI_API_KEY: "sk1, sk2, sk3" }, expected: 2 },
  { name: "Quoted and spaced keys", env: { GEMINI_API_KEYS: ' "  key_a  " , "key_b" ' }, expected: 2 }
];

for (const t of tests) {
  const res = parseApiKeys(t.env);
  const pass = res.length === t.expected;
  console.log(`[Test: ${t.name}] => ${pass ? "PASS" : "FAIL"} (Got ${res.length}, expected ${t.expected})`);
}
