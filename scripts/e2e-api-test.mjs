/**
 * End-to-end smoke test for the batch API + JWT bridge.
 *
 * Signs the same Bearer token lib/operator-api.ts mints on the client and
 * walks the operator flow: crops -> create -> my-batches -> status
 * transitions -> orders. Also checks the auth negatives.
 *
 *   node scripts/e2e-api-test.mjs
 */
import "dotenv/config";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const BASE = "http://localhost:5000";
const OPERATOR_EMAIL = "mufah@mailinator.com"; // April Ruiz (role: operator)
const OTHER_OPERATOR_EMAIL = "doruro@mailinator.com"; // Carter Oneill
const BUYER_EMAIL = "ninutoh@mailinator.com"; // Vladimir Matthews (role: user)
const TEST_BATCH_TITLE = "Rajshahi Himsagar Mango, first pick";

let failures = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`PASS  ${label}`);
  } else {
    failures += 1;
    console.log(`FAIL  ${label}${detail ? ` :: ${detail}` : ""}`);
  }
}

async function call(method, path, { token, body, expect }) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const json = await response.json().catch(() => null);
  check(
    `${method} ${path} -> ${response.status} (want ${expect})`,
    response.status === expect,
    JSON.stringify(json)?.slice(0, 220)
  );

  return { status: response.status, json };
}

async function main() {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET missing");

  // --- Setup: give the operator a farm name and verify them, exactly what
  // the Manage Users page does for a real farmer group.
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.db.collection("user").updateOne(
    { email: OPERATOR_EMAIL },
    { $set: { farmName: "April Fruit Farm", isVerified: true } }
  );
  // Second operator (verified too) to prove the ownership check: verification
  // passes, but the batch belongs to someone else -> 404.
  await mongoose.connection.db
    .collection("user")
    .updateOne({ email: OTHER_OPERATOR_EMAIL }, { $set: { isVerified: true } });
  // Idempotent runs: drop the batch created by a previous run of this script.
  await mongoose.connection.db.collection("batches").deleteMany({
    operatorEmail: OPERATOR_EMAIL,
    title: TEST_BATCH_TITLE,
  });
  console.log("SETUP operators verified\n");

  const operatorToken = jwt.sign(
    { email: OPERATOR_EMAIL, role: "operator" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
  const buyerToken = jwt.sign(
    { email: BUYER_EMAIL, role: "user" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  // --- Auth negatives
  await call("GET", "/batches/my-batches", { expect: 401 });
  await call("GET", "/batches/my-batches", { token: buyerToken, expect: 403 });

  // --- Crops (public) for the Add Batch form
  const crops = await call("GET", "/crops", { expect: 200 });
  const himsagar = (crops.json?.data ?? []).find(
    (crop) => crop.name === "Himsagar Mango"
  );
  check("Himsagar Mango crop exists", Boolean(himsagar), "not found");

  if (!himsagar) throw new Error("no crop to create a batch from");

  // --- Create
  const created = await call("POST", "/batches", {
    token: operatorToken,
    expect: 201,
    body: {
      cropId: himsagar._id,
      title: TEST_BATCH_TITLE,
      description:
        "Tree-ripe Himsagar from Bagha orchards, picked for early dispatch.",
      image: "https://picsum.photos/seed/krishihaat-april/640/420",
      district: "Rajshahi",
      harvestDate: "2027-06-10",
      totalKg: 1200,
      pricePerKg: 235,
      minOrderKg: 10,
      deliveryCharge: 120,
    },
  });

  const batchId = created.json?.data?._id;
  check("created batch has an id", Boolean(batchId));

  // --- Validation negative: harvest date must be future
  await call("POST", "/batches", {
    token: operatorToken,
    expect: 400,
    body: {
      cropId: himsagar._id,
      title: "Past batch",
      description: "Should be rejected",
      image: "https://example.com/x.jpg",
      district: "Rajshahi",
      harvestDate: "2020-01-01",
      totalKg: 100,
      pricePerKg: 10,
      minOrderKg: 1,
      deliveryCharge: 0,
    },
  });

  if (!batchId) throw new Error("cannot continue without a batch id");

  // --- My Batches contains it
  const mine = await call("GET", "/batches/my-batches", {
    token: operatorToken,
    expect: 200,
  });
  const rows = Array.isArray(mine.json?.data) ? mine.json.data : [];
  check(
    "my-batches lists the new batch",
    rows.some((row) => String(row._id) === String(batchId))
  );

  // --- Ownership: another (verified) operator cannot touch it
  const otherToken = jwt.sign(
    { email: OTHER_OPERATOR_EMAIL, role: "operator" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
  await call("PATCH", `/batches/${batchId}/status`, {
    token: otherToken,
    body: { status: "dispatched" },
    expect: 404,
  });

  // --- Status transitions: open -> dispatched -> delivered
  await call("PATCH", `/batches/${batchId}/status`, {
    token: operatorToken,
    body: { status: "delivered" },
    expect: 400, // open cannot jump to delivered
  });
  await call("PATCH", `/batches/${batchId}/status`, {
    token: operatorToken,
    body: { status: "dispatched" },
    expect: 200,
  });
  await call("PATCH", `/batches/${batchId}/status`, {
    token: operatorToken,
    body: { status: "cancelled" },
    expect: 400, // dispatched cannot be cancelled, only delivered
  });
  await call("PATCH", `/batches/${batchId}/status`, {
    token: operatorToken,
    body: { status: "delivered" },
    expect: 200,
  });

  // --- Orders view for the batch (no orders yet)
  const orders = await call("GET", `/batches/${batchId}/orders`, {
    token: operatorToken,
    expect: 200,
  });
  check(
    "orders summary present with zero orders",
    orders.json?.data?.summary?.totalOrders === 0 &&
      Array.isArray(orders.json?.data?.orders)
  );

  // --- Edit the (now delivered) batch -> rejected, only open can be edited
  await call("PATCH", `/batches/${batchId}`, {
    token: operatorToken,
    body: { pricePerKg: 999 },
    expect: 400,
  });

  // Leave the test batch "open" so My Batches shows the full set of actions.
  await mongoose.connection.db.collection("batches").updateOne(
    { operatorEmail: OPERATOR_EMAIL, title: TEST_BATCH_TITLE },
    { $set: { status: "open" } }
  );

  console.log(
    `\n${failures === 0 ? "ALL TESTS PASSED" : `${failures} TEST(S) FAILED`}`
  );
  if (failures > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("E2E RUN FAILED:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
