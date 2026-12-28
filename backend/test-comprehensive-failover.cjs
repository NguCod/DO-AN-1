const fs = require('fs');
const path = require('path');
const dotenvPath = path.join(__dirname, '.env');
if (fs.existsSync(dotenvPath)) {
  require('dotenv').config({ path: dotenvPath });
}

const { parseApiKeys, runGeminiFailover } = require('./src/ai/llmService');

async function runComprehensiveTests() {
  console.log("=== COMPREHENSIVE MULTI-KEY & FAILOVER TESTS ===");

  // 1. Test parseApiKeys scenarios
  console.log("\n[Test 1] parseApiKeys variants:");
  console.log(" - Only GEMINI_API_KEY (comma-separated):", parseApiKeys({ GEMINI_API_KEY: "k1, k2 , \"k3\"" }));
  console.log(" - Only GEMINI_API_KEYS:", parseApiKeys({ GEMINI_API_KEYS: "pk1, pk2" }));
  console.log(" - Both present (GEMINI_API_KEYS priority):", parseApiKeys({ GEMINI_API_KEYS: "a1", GEMINI_API_KEY: "b1, b2" }));
  console.log(" - Empty / missing:", parseApiKeys({}));

  // 2. Test Failover loop with mock outcomes
  console.log("\n[Test 2] Failover simulation (Key 1 fails 401, Key 2 succeeds):");
  const models = ["gemini-3.5-flash-lite", "gemini-3.6-flash"];
  const keys = ["invalid_key", "valid_key"];

  const outcome = await runGeminiFailover(
    models,
    keys.length,
    async (model, keyIndex) => {
      console.log(`  -> Trying model: ${model}, keyIndex: ${keyIndex}`);
      if (keyIndex === 0) {
        const err = new Error("API key not valid");
        err.status = 401;
        return { kind: 'error', error: err };
      }
      return { kind: 'success', text: "Hello from Gemini live simulation!" };
    },
    { sleep: async () => {} }
  );

  console.log("  -> Failover Outcome:", outcome);

  // 3. Test all keys fail scenario
  console.log("\n[Test 3] Failover simulation (All keys fail):");
  const outcomeAllFail = await runGeminiFailover(
    models,
    keys.length,
    async (model, keyIndex) => {
      const err = new Error("Rate limit exceeded");
      err.status = 429;
      return { kind: 'error', error: err };
    },
    { sleep: async () => {} }
  );

  console.log("  -> All fail Outcome response:", outcomeAllFail.response, "| Last error type:", outcomeAllFail.lastErrorType);

  console.log("\nALL TESTS COMPLETED SUCCESSFULLY.");
}

runComprehensiveTests().catch(console.error);
