import { useState } from "react";
import { STATUSES } from "./Dashboard.jsx";

const EMPTY = { company: "", role: "", location: "", link: "", status: "applied", applied_on: "", notes: "" };

export default function ApplicationForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    // send null instead of "" so optional fields stay empty in the database
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === "" ? null : v]));
    try {
      await onSave(clean);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card grid" onSubmit={submit}>
      <input placeholder="Company *" value={form.company} onChange={set("company")} required />
      <input placeholder="Role *" value={form.role} onChange={set("role")} required />
      <input placeholder="Location" value={form.location || ""} onChange={set("location")} />
      <input placeholder="Job link" value={form.link || ""} onChange={set("link")} />
      <select value={form.status} onChange={set("status")}>
        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <input type="date" value={form.applied_on || ""} onChange={set("applied_on")} />
      <textarea placeholder="Notes" value={form.notes || ""} onChange={set("notes")} />
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button type="submit">{form.id ? "Save changes" : "Add"}</button>
        <button type="button" className="link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
