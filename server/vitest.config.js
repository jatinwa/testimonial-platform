import { defineConfig } from "vitest/config";
import path from "node:path";

// Prisma resolves a relative sqlite "file:" URL against wherever the schema
// was generated, not the test runner's cwd — use an absolute path so the
// test process and globalSetup always agree on the same database file.
const testDbPath = path.join(process.cwd(), "prisma", "test.db");

export default defineConfig({
  test: {
    globalSetup: "./tests/globalSetup.js",
    env: {
      DATABASE_URL: `file:${testDbPath}`,
    },
    // Tests share one SQLite file — run the suite sequentially to avoid
    // cross-test data races.
    fileParallelism: false,
  },
});
