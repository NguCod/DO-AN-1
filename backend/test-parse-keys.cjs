const fs = require('fs');
const path = require('path');

// Test parseApiKeys logic
function parseApiKeys(env) {
  const keysEnv = env.GEMINI_API_KEYS;
  const singleKey = env.GEMINI_API_KEY;

  let rawKeys = [];

  if (keysEnv && typeof keysEnv === 'string' && keysEnv.trim()) {
    rawKeys = keysEnv.split(',');
  } else if (singleKey && typeof singleKey === 'string' && singleKey.trim()) {
    rawKeys = [singleKey];
  }

  return rawKeys
    .map(k => (typeof k === 'string' ? k.trim().replace(/^["']|["']$/g, '') : ''))
    .filter(Boolean);
}

console.log("=== UNIT TEST: parseApiKeys ===");

const testCases = [
  { name: "Empty both", env: { GEMINI_API_KEYS: "", GEMINI_API_KEY: "" }, expected: 0 },
  { name: "Single GEMINI_API_KEY", env: { GEMINI_API_KEY: "  key_single_abc  " }, expected: 1 },
  { name: "Multiple GEMINI_API_KEYS with quotes & spaces", env: { GEMINI_API_KEYS: ' "key1", key2 ,   "key3", , ' }, expected: 3 },
  { name: "Priority: GEMINI_API_KEYS overrides GEMINI_API_KEY", env: { GEMINI_API_KEYS: "k1, k2", GEMINI_API_KEY: "k_single" }, expected: 2 },
];

for (const tc of testCases) {
  const res = parseApiKeys(tc.env);
  const pass = res.length === tc.expected;
  console.log(`Test [${tc.name}]: ${pass ? "PASS" : "FAIL"} (Got ${res.length}, expected ${tc.expected})`);
}
