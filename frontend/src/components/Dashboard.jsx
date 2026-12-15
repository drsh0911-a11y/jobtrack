import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import ApplicationForm from "./ApplicationForm.jsx";

export const STATUSES = ["wishlist", "applied", "interview", "offer", "rejected"];
const PAGE_SIZE = 10;

export default function Dashboard({ onUnauthorized }) {
  const [data, setData] = useState({ items: [], total: 0 });
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {...} = edit
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const params = { page, size: PAGE_SIZE };
      if (filter) params.status = filter;
      if (query) params.q = query;
      const [list, s] = await Promise.all([api.list(params), api.stats()]);
      setData(list);
      setStats(s);
      setError("");
    } catch (err) {
      if (err.message.includes("token")) onUnauthorized();
      else setError(err.message);
    }
  }, [page, filter, query, onUnauthorized]);

  useEffect(() => { load(); }, [load]);

  const save = async (form) => {
    if (form.id) await api.update(form.id, form);
    else await api.create(form);
    setEditing(null);
    load();
  };

  const changeStatus = async (app, status) => {
    await api.update(app.id, { status });
    load();
  };

  const remove = async (app) => {
    if (!window.confirm(`Delete ${app.company} – ${app.role}?`)) return;
    await api.remove(app.id);
    load();
  };

  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <>
      {stats && (
        <section className="stats">
          <div className="stat"><b>{stats.total}</b><span>total</span></div>
          {STATUSES.map((s) => (
            <div key={s} className={`stat ${s}`}><b>{stats.by_status[s]}</b><span>{s}</span></div>
          ))}
          <div className="stat"><b>{Math.round(stats.response_rate * 100)}%</b><span>response rate</span></div>
        </section>
      )}

      <section className="toolbar">
        <input placeholder="Search company or role" value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
        <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setEditing({})}>+ Add application</button>
      </section>

      {error && <p className="error">{error}</p>}
      {editing && <ApplicationForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />}

      <table>
        <thead><tr><th>Company</th><th>Role</th><th>Applied</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {data.items.map((a) => (
            <tr key={a.id}>
              <td>{a.link ? <a href={a.link} target="_blank" rel="noreferrer">{a.company}</a> : a.company}</td>
              <td>{a.role}{a.location && <small> · {a.location}</small>}</td>
              <td>{a.applied_on || "—"}</td>
              <td>
                <select className={`pill ${a.status}`} value={a.status} onChange={(e) => changeStatus(a, e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
              <td className="actions">
                <button className="link" onClick={() => setEditing(a)}>Edit</button>
                <button className="link danger" onClick={() => remove(a)}>Delete</button>
              </td>
            </tr>
          ))}
          {data.items.length === 0 && <tr><td colSpan="5" className="empty">No applications yet.</td></tr>}
        </tbody>
      </table>

      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span>Page {page} of {pages}</span>
        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}
