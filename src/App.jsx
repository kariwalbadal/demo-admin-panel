import { useMemo, useState } from "react";
import { USERS, loadOrders, saveOrders, loadAudit, appendAudit, resetDemo, money } from "./data.js";

const BUILD_HOURS = "under an hour";

const STATUS_META = {
  pending: { icon: "◷", cls: "s-pending" },
  paid: { icon: "✓", cls: "s-paid" },
  shipped: { icon: "➤", cls: "s-shipped" },
  refunded: { icon: "↩", cls: "s-refunded" },
  cancelled: { icon: "✕", cls: "s-cancelled" },
};
const Chip = ({ s }) => (
  <span className={`chip ${STATUS_META[s].cls}`}>
    <span aria-hidden="true">{STATUS_META[s].icon}</span> {s}
  </span>
);

function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@demo.co");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const u = USERS[email.trim().toLowerCase()];
    if (u && pw === u.password) onLogin(email.trim().toLowerCase());
    else setErr("Wrong email or password — the demo credentials are listed below.");
  };
  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-lg"><span className="logo">◩</span> Atlas Ops</div>
        <p className="sub">Internal admin panel — spec demo</p>
        <label>Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </label>
        <label>Password
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="primary" type="submit">Sign in</button>
        <div className="demo-creds">
          <strong>Demo credentials</strong>
          <div><code>admin@demo.co</code> / <code>demo123</code> — full access</div>
          <div><code>viewer@demo.co</code> / <code>demo123</code> — read-only</div>
        </div>
      </form>
    </div>
  );
}

function OrderModal({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial || { customer: "", item: "", qty: 1, amount: "", status: "pending", date: new Date().toISOString().slice(0, 10) });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.customer.trim() && f.item.trim() && +f.qty > 0 && +f.amount > 0;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={initial ? "Edit order" : "New order"}>
        <h2>{initial ? `Edit ${initial.id}` : "New order"}</h2>
        <div className="form-grid">
          <label>Customer<input value={f.customer} onChange={set("customer")} /></label>
          <label>Item<input value={f.item} onChange={set("item")} /></label>
          <label>Qty<input type="number" min="1" value={f.qty} onChange={set("qty")} /></label>
          <label>Amount (USD)<input type="number" min="0" step="0.01" value={f.amount} onChange={set("amount")} /></label>
          <label>Status
            <select value={f.status} onChange={set("status")}>
              {Object.keys(STATUS_META).map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Date<input type="date" value={f.date} onChange={set("date")} /></label>
        </div>
        <div className="modal-actions">
          <button className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!ok} onClick={() => onSave({ ...f, qty: +f.qty, amount: +f.amount })}>
            {initial ? "Save changes" : "Create order"}
          </button>
        </div>
      </div>
    </div>
  );
}

function diff(a, b) {
  return ["customer", "item", "qty", "amount", "status", "date"]
    .filter((k) => String(a[k]) !== String(b[k]))
    .map((k) => `${k}: ${a[k]} → ${b[k]}`).join(", ") || "no changes";
}

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState("orders");
  const [orders, setOrders] = useState(loadOrders);
  const [audit, setAudit] = useState(loadAudit);
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [sort, setSort] = useState({ key: "date", dir: -1 });
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null); // null | "new" | order object
  const PAGE = 12;

  const me = user ? USERS[user] : null;
  const isAdmin = me?.role === "admin";

  const log = (action, target, detail) => setAudit((a) => appendAudit(a, user, action, target, detail));

  const login = (email) => {
    setUser(email);
    setAudit((a) => appendAudit(a, email, "login", "—", `signed in (${USERS[email].role})`));
  };

  const filtered = useMemo(() => {
    const ql = q.toLowerCase();
    return orders
      .filter((o) => (o.id + o.customer + o.item).toLowerCase().includes(ql))
      .filter((o) => statusF === "all" || o.status === statusF)
      .sort((a, b) => {
        const va = a[sort.key], vb = b[sort.key];
        return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir;
      });
  }, [orders, q, statusF, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);

  const revenue = orders.filter((o) => ["paid", "shipped"].includes(o.status)).reduce((s, o) => s + o.amount, 0);
  const openCount = orders.filter((o) => o.status === "pending").length;
  const refunded = orders.filter((o) => o.status === "refunded").length;

  if (!user) return <Login onLogin={login} />;

  const th = (key, label) => (
    <th onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }))} className="sortable">
      {label} {sort.key === key ? (sort.dir > 0 ? "↑" : "↓") : ""}
    </th>
  );

  return (
    <div className="app">
      <aside>
        <div className="brand"><span className="logo">◩</span> Atlas Ops</div>
        <nav>
          <button className={view === "orders" ? "on" : ""} onClick={() => setView("orders")}>⬒ Orders</button>
          <button className={view === "audit" ? "on" : ""} onClick={() => setView("audit")}>≣ Audit log</button>
        </nav>
        <div className="side-foot">
          <div className="whoami">
            <div className="avatar">{me.name.split(" ").map((w) => w[0]).join("")}</div>
            <div>
              <div className="uname">{me.name}</div>
              <span className={`role role-${me.role}`}>{me.role}</span>
            </div>
          </div>
          <button className="ghost small" onClick={() => { setUser(null); setView("orders"); }}>Sign out</button>
          <button className="ghost small" onClick={() => { resetDemo(); setOrders(loadOrders()); setAudit(loadAudit()); }}>
            Reset demo data
          </button>
        </div>
      </aside>

      <main>
        {view === "orders" ? (
          <>
            <header className="page-head">
              <h1>Orders</h1>
              {isAdmin
                ? <button className="primary" onClick={() => setModal("new")}>+ New order</button>
                : <span className="ro-note" title="Sign in as admin@demo.co to edit">Read-only — viewer role</span>}
            </header>
            <div className="stats">
              <div className="stat"><span className="stat-l">Revenue (paid + shipped)</span><span className="stat-v">{money(revenue)}</span></div>
              <div className="stat"><span className="stat-l">Open orders</span><span className="stat-v">{openCount}</span></div>
              <div className="stat"><span className="stat-l">Refunds</span><span className="stat-v">{refunded}</span></div>
              <div className="stat"><span className="stat-l">Avg order</span><span className="stat-v">{money(revenue / Math.max(1, orders.length - refunded))}</span></div>
            </div>
            <div className="filters">
              <input placeholder="Search id, customer, item…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} aria-label="Search orders" />
              <select value={statusF} onChange={(e) => { setStatusF(e.target.value); setPage(0); }} aria-label="Filter by status">
                <option value="all">All statuses</option>
                {Object.keys(STATUS_META).map((s) => <option key={s}>{s}</option>)}
              </select>
              <span className="count">{filtered.length} orders</span>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr>{th("id", "Order")}{th("customer", "Customer")}{th("item", "Item")}{th("qty", "Qty")}{th("amount", "Amount")}{th("status", "Status")}{th("date", "Date")}<th /></tr></thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id}>
                      <td className="mono">{o.id}</td>
                      <td>{o.customer}</td>
                      <td className="item">{o.item}</td>
                      <td>{o.qty}</td>
                      <td className="num">{money(o.amount)}</td>
                      <td><Chip s={o.status} /></td>
                      <td className="muted">{o.date}</td>
                      <td className="actions">
                        <button className="ghost small" disabled={!isAdmin} onClick={() => setModal(o)}>Edit</button>
                        <button className="ghost small danger" disabled={!isAdmin} onClick={() => {
                          if (confirm(`Delete ${o.id}? This is recorded in the audit log.`)) {
                            setOrders((os) => { const next = os.filter((x) => x.id !== o.id); saveOrders(next); return next; });
                            log("delete", o.id, `${o.customer} — ${o.item} (${money(o.amount)})`);
                          }
                        }}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <button className="ghost small" disabled={page === 0} onClick={() => setPage(page - 1)}>← Prev</button>
              <span>Page {page + 1} of {pages}</span>
              <button className="ghost small" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          </>
        ) : (
          <>
            <header className="page-head"><h1>Audit log</h1></header>
            <p className="sub">Every create, edit, delete, and sign-in — who, when, and what changed. Newest first.</p>
            <div className="table-scroll">
              <table>
                <thead><tr><th>When (UTC)</th><th>Actor</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
                <tbody>
                  {audit.map((e, i) => (
                    <tr key={i}>
                      <td className="mono muted">{e.ts}</td>
                      <td>{e.actor}</td>
                      <td><span className={`act act-${e.action}`}>{e.action}</span></td>
                      <td className="mono">{e.target}</td>
                      <td className="detail">{e.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <footer>
          Built by <a href="https://badalkariwal.com">Badal Kariwal</a> in {BUILD_HOURS} as a spec demo
          — synthetic data, no real company · <a href="https://github.com/kariwalbadal/demo-admin-panel">code on GitHub</a> ·
          <a href="https://badalkariwal.com"> more demos</a>
        </footer>
      </main>

      {modal && (
        <OrderModal
          initial={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSave={(f) => {
            if (modal === "new") {
              const id = `ORD-${1100 + orders.length}`;
              const o = { id, ...f };
              setOrders((os) => { const next = [o, ...os]; saveOrders(next); return next; });
              log("create", id, `created (${f.item} ×${f.qty}, ${money(+f.amount)})`);
            } else {
              setOrders((os) => { const next = os.map((x) => (x.id === modal.id ? { ...x, ...f } : x)); saveOrders(next); return next; });
              log("update", modal.id, diff(modal, f));
            }
            setModal(null);
          }}
        />
      )}
    </div>
  );
}
