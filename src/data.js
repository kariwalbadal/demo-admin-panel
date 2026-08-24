// Deterministic seed + localStorage-backed store with an audit trail.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = (a) => a[Math.floor(rand() * a.length)];

export const USERS = {
  "admin@demo.co": { name: "Avery Chen", role: "admin", password: "demo123" },
  "viewer@demo.co": { name: "Jordan Silva", role: "viewer", password: "demo123" },
};

const FIRST = ["Maya", "Liam", "Sofia", "Noah", "Ava", "Ethan", "Zoe", "Lucas", "Mia", "Owen",
  "Isla", "Caleb", "Ruby", "Felix", "Nora", "Jonah", "Elsie", "Miles", "Tessa", "Reid"];
const LAST = ["Alvarez", "Brooks", "Carey", "Donovan", "Ellis", "Fraser", "Gould", "Hendrix",
  "Ibrahim", "Jennings", "Kwan", "Lindqvist", "Moreau", "Nakamura", "Osei", "Petrov"];
const ITEMS = [
  ["Cordless impact driver 18V", 129], ["Safety glasses (12-pack)", 34],
  ["Nitrile gloves L (case)", 58], ["LED work light 5000lm", 76],
  ["Heavy-duty tarp 12×16", 45], ["Ratchet strap set", 39],
  ["Shop towels (10 rolls)", 22], ["Extension cord 50ft 12AWG", 64],
  ["Tool chest 5-drawer", 289], ["Air compressor 6-gal", 148],
  ["Laser level cross-line", 92], ["Step ladder 6ft fiberglass", 117],
];
const STATUSES = ["pending", "paid", "shipped", "refunded", "cancelled"];
const WEIGHTS = [0.18, 0.3, 0.38, 0.08, 0.06];

function status() {
  let r = rand(), acc = 0;
  for (let i = 0; i < STATUSES.length; i++) { acc += WEIGHTS[i]; if (r < acc) return STATUSES[i]; }
  return "paid";
}

function seedOrders() {
  return Array.from({ length: 48 }, (_, i) => {
    const [item, price] = pick(ITEMS);
    const qty = 1 + Math.floor(rand() * 8);
    const d = new Date(Date.UTC(2026, 7, 24) - Math.floor(rand() * 45) * 86400000);
    return {
      id: `ORD-${1099 - i}`,
      customer: `${pick(FIRST)} ${pick(LAST)}`,
      email: null, // intentionally empty in the demo dataset
      item, qty,
      amount: +(price * qty).toFixed(2),
      status: status(),
      date: d.toISOString().slice(0, 10),
    };
  });
}

const SEED_AUDIT = [
  { ts: "2026-08-23 16:41", actor: "admin@demo.co", action: "update", target: "ORD-1071", detail: "status: pending → paid" },
  { ts: "2026-08-23 11:08", actor: "admin@demo.co", action: "create", target: "ORD-1052", detail: "created (Laser level cross-line ×2)" },
  { ts: "2026-08-22 09:55", actor: "viewer@demo.co", action: "login", target: "—", detail: "signed in (viewer)" },
  { ts: "2026-08-21 18:20", actor: "admin@demo.co", action: "delete", target: "ORD-1101", detail: "duplicate order removed" },
];

const K_ORDERS = "atlas.orders.v1", K_AUDIT = "atlas.audit.v1";

export function loadOrders() {
  try { const v = JSON.parse(localStorage.getItem(K_ORDERS)); if (Array.isArray(v)) return v; } catch { /* re-seed */ }
  const s = seedOrders(); localStorage.setItem(K_ORDERS, JSON.stringify(s)); return s;
}
export function saveOrders(o) { localStorage.setItem(K_ORDERS, JSON.stringify(o)); }

export function loadAudit() {
  try { const v = JSON.parse(localStorage.getItem(K_AUDIT)); if (Array.isArray(v)) return v; } catch { /* re-seed */ }
  localStorage.setItem(K_AUDIT, JSON.stringify(SEED_AUDIT)); return SEED_AUDIT;
}
export function appendAudit(list, actor, action, target, detail) {
  const ts = new Date().toISOString().slice(0, 16).replace("T", " ");
  const next = [{ ts, actor, action, target, detail }, ...list];
  localStorage.setItem(K_AUDIT, JSON.stringify(next));
  return next;
}
export function resetDemo() {
  localStorage.removeItem(K_ORDERS); localStorage.removeItem(K_AUDIT);
}

export const money = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
