/**
 * One-time migration: the API used to connect without a database name, so
 * mongoose defaulted to the `test` database while better-auth (the Next.js
 * client) writes to `krishihaat-client`. Now that .env points at
 * `krishihaat-client`, this copies the existing batches/crops/orders over so
 * no data is left behind.
 *
 * Safe to re-run: documents that already exist at the target are skipped.
 *
 *   node scripts/migrate-to-client-db.mjs
 */
import "dotenv/config";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is not set - check the .env file");
}

// Strip a trailing database name (if any) so we can reach both databases.
const baseUri = uri.replace(/\/[^/?]+(\?|$)/, "/$1");

const SOURCE_DB = "test";
const TARGET_DB = "krishihaat-client";
const COLLECTIONS = ["batches", "crops", "orders"];

const client = new MongoClient(baseUri);

async function main() {
  await client.connect();

  const source = client.db(SOURCE_DB);
  const target = client.db(TARGET_DB);

  console.log(`Migrating ${SOURCE_DB} -> ${TARGET_DB}`);

  for (const name of COLLECTIONS) {
    const docs = await source.collection(name).find({}).toArray();
    let copied = 0;

    for (const doc of docs) {
      const exists = await target
        .collection(name)
        .findOne({ _id: doc._id }, { projection: { _id: 1 } });

      if (exists) continue;

      try {
        await target.collection(name).insertOne(doc);
        copied++;
      } catch (error) {
        // 11000 = duplicate key (raced or already present) — skip it.
        if (error && error.code !== 11000) throw error;
      }
    }

    console.log(`  ${name}: copied ${copied} of ${docs.length} documents`);
  }

  const batches = await target.collection("batches").countDocuments();
  const crops = await target.collection("crops").countDocuments();
  console.log(`Done. Target now has ${batches} batches and ${crops} crops.`);
}

main()
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
