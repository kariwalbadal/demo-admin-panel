# Atlas Ops — internal admin panel

**Spec demo, built in under an hour.** Synthetic data, no real company. Live at
[badalkariwal.com/demos/admin-panel](https://badalkariwal.com/demos/admin-panel/) —
demo credentials are shown on the login screen.

The Retool-class internal panel, hand-built: login, role-based access (admin vs read-only
viewer), full CRUD on an orders table with search / filter / sort / pagination, and an audit
log that records every create, edit, delete, and sign-in with a field-level diff.

- 48 seeded orders, deterministic dataset; changes persist to localStorage ("Reset demo data" restores the seed)
- Viewer role sees disabled actions, not hidden ones — honest UI for internal tools
- React + Vite, no UI framework

```bash
npm install && npm run dev
```

Built by [Badal Kariwal](https://badalkariwal.com) as a portfolio spec demo —
[more demos & the free 48-hour build offer](https://badalkariwal.com).
