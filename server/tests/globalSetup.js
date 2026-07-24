import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const testDbPath = path.join(process.cwd(), "prisma", "test.db");

// Runs once before the whole test suite: gives tests a clean, disposable
// SQLite database instead of touching the dev.db used for manual testing.
export default function setup() {
  for (const suffix of ["", "-journal"]) {
    const file = testDbPath + suffix;
    if (fs.existsSync(file)) fs.rmSync(file);
  }

  execSync("npx prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: "inherit",
  });

  return () => {
    for (const suffix of ["", "-journal"]) {
      const file = testDbPath + suffix;
      if (fs.existsSync(file)) fs.rmSync(file);
    }
  };
}
