/**
 * Run with: npx tsx scripts/migrate.ts
 *
 * Standalone schema sync — applies ensure-schema.ts's CREATE TABLE /
 * ALTER TABLE patches without touching any data. Use this:
 *   - Right now, once, to fix the current "no such column: citizen_id"
 *     crash without needing to reseed first.
 *   - On a fresh clone/machine before running the app for the first time.
 *   - Any time schema.ts changes, going forward.
 *
 * scripts/seed-demo-cases.ts also calls ensureSchema() itself, so
 * running that script alone is equally sufficient — this file exists
 * for the case where you want to sync schema WITHOUT reseeding.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { ensureSchema } from "@/lib/db/ensure-schema";

ensureSchema()
  .then(() => {
    console.log("Schema is up to date.");
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });