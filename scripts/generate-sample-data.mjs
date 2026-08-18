// Generates a realistic synthetic merchant network + transaction history for
// the bundled demo dataset. Not run at build time — re-run manually if you
// want a fresh random sample:
//
//   node scripts/generate-sample-data.mjs
//
// Writes public/sample-data/{merchants,transactions}_sample.csv.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "sample-data");

const STATES = [
  ["Maharashtra", 0.19],
  ["Gujarat", 0.14],
  ["Uttar Pradesh", 0.11],
  ["Bihar", 0.08],
  ["West Bengal", 0.07],
  ["Rajasthan", 0.07],
  ["Madhya Pradesh", 0.06],
  ["Tamil Nadu", 0.05],
  ["Karnataka", 0.05],
  ["Telangana", 0.04],
  ["Delhi", 0.03],
  ["Punjab", 0.03],
  ["Haryana", 0.02],
  ["Odisha", 0.02],
  ["Assam", 0.02],
  ["Jharkhand", 0.01],
  ["Kerala", 0.01],
];

const CITIES_BY_STATE = {
  Maharashtra: ["Pune", "Nagpur", "Nashik", "Aurangabad", "Kolhapur"],
  Gujarat: ["Surat", "Rajkot", "Vadodara", "Bhavnagar", "Anand"],
  "Uttar Pradesh": ["Kanpur", "Varanasi", "Agra", "Meerut", "Gorakhpur"],
  Bihar: ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"],
  "West Bengal": ["Howrah", "Siliguri", "Durgapur", "Asansol"],
  Rajasthan: ["Jaipur", "Jodhpur", "Udaipur", "Kota"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur", "Gwalior"],
  "Tamil Nadu": ["Coimbatore", "Madurai", "Salem", "Trichy"],
  Karnataka: ["Mysore", "Hubli", "Belgaum", "Mangalore"],
  Telangana: ["Warangal", "Nizamabad", "Karimnagar"],
  Delhi: ["New Delhi", "Dwarka", "Rohini"],
  Punjab: ["Ludhiana", "Amritsar", "Jalandhar"],
  Haryana: ["Gurugram", "Faridabad", "Panipat"],
  Odisha: ["Bhubaneswar", "Cuttack", "Rourkela"],
  Assam: ["Guwahati", "Silchar"],
  Jharkhand: ["Ranchi", "Jamshedpur"],
  Kerala: ["Kochi", "Thrissur", "Kollam"],
};

const CATEGORIES = [
  "Kirana Store",
  "Mobile Recharge Outlet",
  "CSC (Common Service Center)",
  "Electronics Store",
  "Medical Store",
  "General Store",
  "Mobile Shop",
  "Stationery Shop",
  "Travel Agency",
  "Cyber Cafe",
];

// Fraction of merchants ever given access to each secondary service — kept
// deliberately low for a few services so genuine low-penetration segments
// exist (the basis for partner/distribution opportunity detection). Without
// this, every merchant would eventually roll every service by chance over
// a long observation window and no real "gap" would exist to detect.
const SERVICE_POPULARITY = {
  AEPS: 0.55,
  UTILITY_BILL: 0.5,
  RECHARGE: 0.45,
  INSURANCE: 0.3,
  FASTAG: 0.28,
  TRAVEL_BOOKING: 0.18,
  FOREX: 0.15,
  LENDING_REFERRAL: 0.15,
  CREDIT_CARD_REFERRAL: 0.12,
};

const N_MERCHANTS = 200;
const TODAY = new Date(); // generation date; dataset is relative to "now"
const DAYS_BACK = 120; // ~4 months of history

function rand(min, max) {
  return Math.random() * (max - min) + min;
}
function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}
function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}
function weightedPick(pairs) {
  const r = Math.random();
  let acc = 0;
  for (const [val, w] of pairs) {
    acc += w;
    if (r <= acc) return val;
  }
  return pairs[pairs.length - 1][0];
}
function daysAgo(n) {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function csvEscape(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCsv(rows, columns) {
  const header = columns.join(",");
  const lines = rows.map((r) => columns.map((c) => csvEscape(r[c])).join(","));
  return [header, ...lines].join("\n") + "\n";
}

// ---------- Merchants ----------

const merchants = [];
for (let i = 0; i < N_MERCHANTS; i++) {
  const state = weightedPick(STATES);
  const cities = CITIES_BY_STATE[state] || ["Unknown"];
  const externalId = `MID-${1301 + i}`;
  const onboardedDaysAgo = randInt(30, 720);

  // Assign a behavioural profile that drives transaction generation below.
  let profile = "normal";
  const isMhGj = state === "Maharashtra" || state === "Gujarat";
  const r = Math.random();
  if (isMhGj && r < 0.35) profile = "declining_dmt";
  else if (r < 0.12) profile = "dmt_heavy_no_utility";
  else if (r < 0.2) profile = "high_volume_stable";
  else if (r < 0.35) profile = "inactive_high_value";
  else if (r < 0.45) profile = "inactive_low_value";
  else if (r < 0.48) profile = "risk_failures";
  else if (r < 0.5) profile = "risk_spike";

  // Fixed subset of secondary services this merchant ever transacts in —
  // assigned once, not re-rolled per day, so per-service penetration across
  // the network reflects SERVICE_POPULARITY rather than converging to ~100%.
  let assignedServices = Object.keys(SERVICE_POPULARITY).filter((svc) => Math.random() < SERVICE_POPULARITY[svc]);
  if (profile === "dmt_heavy_no_utility") {
    assignedServices = assignedServices.filter((s) => s !== "UTILITY_BILL");
  }
  if (profile === "high_volume_stable") {
    // Boost breadth for the upsell/credit profile so it has enough activity
    // to stand out, while still respecting the cross-sell exclusion above.
    const extra = Object.keys(SERVICE_POPULARITY).filter(() => Math.random() < 0.5);
    assignedServices = Array.from(new Set([...assignedServices, ...extra]));
  }

  merchants.push({
    external_id: externalId,
    name: `Merchant #${1301 + i}`,
    category: pick(CATEGORIES),
    state,
    city: pick(cities),
    status: profile === "inactive_low_value" && Math.random() < 0.3 ? "inactive" : "active",
    onboarded_date: daysAgo(onboardedDaysAgo),
    _profile: profile,
    _services: assignedServices,
  });
}

// ---------- Transactions ----------

const transactions = [];

function addTxn(merchant, serviceCode, day, amount, failed = false) {
  const commissionRate = {
    DMT: 0.006,
    AEPS: 0.004,
    UTILITY_BILL: 0.012,
    RECHARGE: 0.02,
    INSURANCE: 0.15,
    LENDING_REFERRAL: 0.3,
    FASTAG: 0.01,
    CREDIT_CARD_REFERRAL: 0.5,
    FOREX: 0.008,
    TRAVEL_BOOKING: 0.05,
  }[serviceCode];
  transactions.push({
    merchant_external_id: merchant.external_id,
    service_code: serviceCode,
    amount: Math.round(amount),
    commission: failed ? 0 : Math.round(amount * commissionRate),
    status: failed ? "failed" : "success",
    txn_date: day,
  });
}

for (const m of merchants) {
  const profile = m._profile;

  // Baseline recent-30d and prior-30d DMT daily volume before profile skew.
  const baseDailyDmt = rand(800, 4000);
  const baseDailyOther = rand(300, 2000);

  const activeUntilDaysAgo =
    profile === "inactive_high_value"
      ? randInt(20, 55)
      : profile === "inactive_low_value"
      ? randInt(15, 90)
      : 0;

  for (let d = DAYS_BACK; d >= 0; d--) {
    if (d < activeUntilDaysAgo) break; // merchant went dark before this day

    const isRecent30 = d <= 30;
    const dayStr = daysAgo(d);

    // Skip some days randomly to look like real daily variance.
    const activityChance =
      profile === "high_volume_stable" ? 0.75 : profile === "dmt_heavy_no_utility" ? 0.55 : 0.4;
    if (Math.random() > activityChance) continue;

    // DMT volume, with the engineered MoM decline concentrated in MH/GJ.
    let dmtMultiplier = 1;
    if (profile === "declining_dmt" && isRecent30) {
      dmtMultiplier = rand(0.25, 0.55); // sharp recent drop
    } else if (profile === "high_volume_stable") {
      dmtMultiplier = rand(2, 3.5);
    } else if (profile === "dmt_heavy_no_utility") {
      dmtMultiplier = rand(1.8, 3);
    }

    const dmtAmount = baseDailyDmt * dmtMultiplier * rand(0.6, 1.4);
    if (dmtAmount > 50) {
      const failRate = profile === "risk_failures" && isRecent30 ? 0.35 : 0.04;
      addTxn(m, "DMT", dayStr, dmtAmount, Math.random() < failRate);
    }

    // Sudden anomalous spike for the risk agent to catch.
    if (profile === "risk_spike" && d === 3) {
      addTxn(m, "AEPS", dayStr, baseDailyOther * 12, false);
    }

    // Other services — drawn only from this merchant's fixed assigned set,
    // so network-wide penetration per service stays realistic.
    const otherServices = m._services;
    if (otherServices.length === 0) continue;

    const nServices = profile === "high_volume_stable" ? randInt(2, 4) : randInt(0, 2);
    for (let k = 0; k < nServices; k++) {
      const svc = pick(otherServices);
      const mult = profile === "high_volume_stable" ? rand(1.5, 3) : 1;
      const amount = baseDailyOther * mult * rand(0.3, 1.5);
      if (amount > 30) {
        const failRate = profile === "risk_failures" && isRecent30 && svc === "DMT" ? 0.35 : 0.05;
        addTxn(m, svc, dayStr, amount, Math.random() < failRate);
      }
    }
  }
}

for (const m of merchants) delete m._profile;

writeFileSync(
  path.join(OUT_DIR, "merchants_sample.csv"),
  toCsv(merchants, ["external_id", "name", "category", "state", "city", "status", "onboarded_date"])
);
writeFileSync(
  path.join(OUT_DIR, "transactions_sample.csv"),
  toCsv(transactions, ["merchant_external_id", "service_code", "amount", "commission", "status", "txn_date"])
);

console.log(`Generated ${merchants.length} merchants and ${transactions.length} transactions.`);
