import { useEffect, useState } from "react";
import { request } from "../api";
import DataTable from "../components/DataTable";

const blank = { costingName: "", costingPrice: "", date: new Date().toISOString().slice(0, 10) };
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value || 0);

export default function Outgoing() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [selected, setSelected] = useState([]);

  async function load(archived = showArchive) {
    setRows(await request(`/outgoing?includeDeleted=${archived}`));
    setSelected([]);
  }
  useEffect(() => { load(showArchive); }, [showArchive]);

  async function submit(e) {
    e.preventDefault();
    await request(editing ? `/outgoing/${editing}` : "/outgoing", {
      method: editing ? "PUT" : "POST",
      body: JSON.stringify(form)
    });
    setForm(blank);
    setEditing(null);
    setShowForm(false);
    load();
  }

  async function remove(row) {
    await request(`/outgoing/${row._id}`, { method: "DELETE" });
    load();
  }

  function openCreate() {
    setEditing(null);
    setForm(blank);
    setShowForm(true);
  }

  function closeForm() {
    setEditing(null);
    setForm(blank);
    setShowForm(false);
  }

  async function restore(row) {
    await request(`/outgoing/${row._id}/restore`, { method: "PATCH" });
    await load(true);
  }

  async function bulkHardDelete() {
    if (!selected.length) return;
    await request("/archive/hard-delete", { method: "POST", body: JSON.stringify({ type: "outgoing", ids: selected }) });
    await load(true);
  }

  function toggleSelected(id) {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  const columns = [
    { key: "costingName", label: "Costing Name" },
    { key: "costingPrice", label: "Costing Price", render: r => money(r.costingPrice) },
    { key: "date", label: "Date", render: r => r.date ? new Date(r.date).toLocaleDateString() : "" }
  ];

  const filteredRows = rows.filter(row => {
    const date = row.date ? String(row.date).slice(0, 10) : "";
    return (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
  });

  return (
    <div>
      <div className="page-heading">
        <h1>{showArchive ? "Outgoing Archive" : "Outgoing Costs"}</h1>
        <div className="heading-actions">
          {!showArchive && <button className="primary" onClick={openCreate}>Create</button>}
          <button className="secondary" onClick={() => setShowArchive(current => !current)}>{showArchive ? "Back" : "🗄 Archive"}</button>
          {showArchive && <button className="danger-button" disabled={!selected.length} onClick={bulkHardDelete}>Delete Permanently ({selected.length})</button>}
        </div>
      </div>
      {showForm && <div className="form-overlay" role="dialog" aria-modal="true">
      <form className="entry-form modal-form simple" onSubmit={submit}>
        <div className="modal-heading"><h2>{editing ? "Edit Outgoing Cost" : "Create Outgoing Cost"}</h2><button type="button" className="secondary" onClick={closeForm}>Close</button></div>
        <label className="form-field"><span>Costing Name</span><input required value={form.costingName} onChange={e => setForm({...form, costingName: e.target.value})} /></label>
        <label className="form-field"><span>Costing Price</span><input required type="number" min="0" step="0.01" value={form.costingPrice} onChange={e => setForm({...form, costingPrice: e.target.value})} /></label>
        <label className="form-field"><span>Date</span><input required type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></label>
        <button className="primary" type="submit">{editing ? "Update cost" : "Add cost"}</button>
        {editing && <button type="button" onClick={closeForm}>Cancel</button>}
      </form>
      </div>}
      <div className="filter-bar date-filter-bar">
        <label className="form-field"><span>From Date</span><input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} /></label>
        <label className="form-field"><span>To Date</span><input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} /></label>
        <button className="secondary clear-filter" type="button" onClick={() => { setDateFrom(""); setDateTo(""); }}>Clear Filters</button>
      </div>
      <DataTable
        columns={showArchive ? [{ key: "select", label: "Select", render: r => <input type="checkbox" checked={selected.includes(r._id)} onChange={() => toggleSelected(r._id)} /> }, ...columns] : columns}
        rows={filteredRows}
        actions={showArchive
          ? row => <button onClick={() => restore(row)}>Restore</button>
          : row => <><button onClick={() => { setEditing(row._id); setForm({ costingName: row.costingName, costingPrice: row.costingPrice, date: row.date?.slice(0, 10) || "" }); setShowForm(true); }}>Edit</button><button className="icon-button" title="Archive" onClick={() => remove(row)}>🗄</button></>}
      />
    </div>
  );
}
