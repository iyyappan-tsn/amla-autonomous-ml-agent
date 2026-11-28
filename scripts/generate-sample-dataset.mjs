import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "public/sample-datasets/customer_churn_sample.csv");

let seed = 20261128;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function pick(values) {
  return values[Math.floor(random() * values.length)];
}

const contracts = ["Monthly", "Annual", "Two-year"];
const paymentMethods = ["Credit Card", "Bank Transfer", "Mailed Check", "Electronic Check"];

const rows = [];
for (let index = 1; index <= 160; index += 1) {
  const tenureMonths = 1 + Math.floor(random() * 60);
  const monthlySpend = 45 + random() * 105;
  const contractType = pick(contracts);
  const paymentMethod = pick(paymentMethods);
  const supportTickets = Math.floor(random() * 10);
  const avgSessionMinutes = 5 + random() * 85;
  const numProducts = 1 + Math.floor(random() * 5);
  const isPaperlessBilling = random() > 0.35;
  const hasPremiumSupport = random() > 0.75;

  const churnScore =
    -2.8 +
    supportTickets * 0.42 -
    tenureMonths * 0.035 +
    (monthlySpend - 45) * 0.008 +
    (contractType === "Monthly" ? 0.9 : contractType === "Annual" ? 0.1 : -0.7) +
    (paymentMethod === "Electronic Check" ? 0.7 : 0) +
    (hasPremiumSupport ? -0.8 : 0) +
    (numProducts >= 3 ? -0.4 : 0) +
    (isPaperlessBilling ? -0.15 : 0) +
    (random() - 0.5) * 0.8;

  rows.push(
    [
      `CUST-${String(index).padStart(4, "0")}`,
      tenureMonths,
      monthlySpend.toFixed(2),
      contractType,
      paymentMethod,
      supportTickets,
      avgSessionMinutes.toFixed(1),
      numProducts,
      isPaperlessBilling,
      hasPremiumSupport,
      churnScore > 0 ? "true" : "false",
    ].join(","),
  );
}

mkdirSync(dirname(output), { recursive: true });
writeFileSync(
  output,
  [
    "customer_id,tenure_months,monthly_spend,contract_type,payment_method,support_tickets,avg_session_minutes,num_products,is_paperless_billing,has_premium_support,churned",
    ...rows,
  ].join("\n") + "\n",
);

console.log(`Wrote ${rows.length} sample rows to ${output}`);
