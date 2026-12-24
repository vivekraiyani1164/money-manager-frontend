import { useEffect, useState } from "react";
import { request } from "../api";
import DataTable from "../components/DataTable";

const blank = { orderNo: "", customerName: "", customerEmail: "", referenceNumber: "", referenceUrl: "", price: "", material: "", orderStatus: "Pending", reviewStatus: "Pending", materialRate: "", date: new Date().toISOString().slice(0, 10) };
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value || 0);
const formatDate = value => value ? new Date(value).toLocaleDateString() : "";

export default function Incoming() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [costTarget, setCostTarget] = useState(null);
  const [costAmount, setCostAmount] = useState("");
  const [detailTarget, setDetailTarget] = useState(null);
  const [showArchive, setShowArchive] = useState(false);
  const [selected, setSelected] = useState([]);
  const [filters, setFilters] = useState({
    orderNo: "",
    dateFrom: "",
    dateTo: "",
    orderStatus: "",
    reviewStatus: ""
  });

  async function load(archived = showArchive) {
    try {
      setRows(await request(`/incoming?includeDeleted=${archived}`));
      setSelected([]);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(showArchive); }, [showArchive]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const method = editing ? "PUT" : "POST";
      const path = editing ? `/incoming/${editing}` : "/incoming";
      await request(path, { method, body: JSON.stringify(form) });
      setForm(blank);
      setEditing(null);
      setShowForm(false);
      load();
    } catch (e) { setError(e.message); }
  }

  function edit(row) {
    setEditing(row._id);
    setForm({
      orderNo: row.orderNo,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      referenceNumber: row.referenceNumber,
      referenceUrl: row.referenceUrl || "",
      price: row.price,
      material: row.material,
      orderStatus: row.orderStatus,
      reviewStatus: row.reviewStatus || "Pending",
      materialRate: row.materialRate,
      date: row.date ? row.date.slice(0, 10) : ""
    });
  }

  async function remove(row) {
    await request(`/incoming/${row._id}`, { method: "DELETE" });
    load();
  }

  async function restore(row) {
    await request(`/incoming/${row._id}/restore`, { method: "PATCH" });
    load();
  }

  async function bulkHardDelete() {
    if (!selected.length) return;
    await request("/archive/hard-delete", {
      method: "POST",
      body: JSON.stringify({ type: "incoming", ids: selected })
    });
    await load(true);
  }

  function toggleSelected(id) {
    setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  function rowDate(row) {
    return row.date ? String(row.date).slice(0, 10) : "";
  }

  const filteredRows = rows.filter(row => {
    const matchesOrderNo = !filters.orderNo ||
      String(row.orderNo || "").toLowerCase().includes(filters.orderNo.toLowerCase());
    const matchesOrderStatus = !filters.orderStatus || row.orderStatus === filters.orderStatus;
    const matchesReviewStatus = !filters.reviewStatus || row.reviewStatus === filters.reviewStatus;
    const date = rowDate(row);
    const matchesFrom = !filters.dateFrom || date >= filters.dateFrom;
    const matchesTo = !filters.dateTo || date <= filters.dateTo;
    return matchesOrderNo && matchesOrderStatus && matchesReviewStatus && matchesFrom && matchesTo;
  });

  function clearFilters() {
    setFilters({ orderNo: "", dateFrom: "", dateTo: "", orderStatus: "", reviewStatus: "" });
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

  async function submitCost(e) {
    e.preventDefault();
    try {
      setError("");
      await request(`/incoming/${costTarget._id}/cost`, {
        method: "PATCH",
        body: JSON.stringify({ cost: costAmount })
      });
      setCostTarget(null);
      setCostAmount("");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateStatus(row, changes) {
    try {
      setError("");
      await request(`/incoming/${row._id}`, {
        method: "PUT",
        body: JSON.stringify({
          orderNo: row.orderNo,
          customerName: row.customerName,
          customerEmail: row.customerEmail,
          referenceNumber: row.referenceNumber,
          referenceUrl: row.referenceUrl || "",
          price: row.price,
          material: row.material,
          orderStatus: changes.orderStatus || row.orderStatus,
          reviewStatus: changes.reviewStatus || row.reviewStatus || "Pending",
          materialRate: row.materialRate,
          date: row.date
        })
      });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const columns = [
    { key: "orderNo", label: "Order No." },
    { key: "customerName", label: "Customer" },
    { key: "price", label: "Price", render: r => money(r.price) },
    { key: "cost", label: "Cost", render: r => money(r.cost) },
    { key: "profit", label: "Profit", render: r => money(r.profit) },
    {
      key: "reviewStatus",
      label: "Review Status",
      render: r => (
        <select
          className={`table-status review-${String(r.reviewStatus || "Pending").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
          value={r.reviewStatus || "Pending"}
          onChange={e => updateStatus(r, { reviewStatus: e.target.value })}
        >
          <option>Pending</option>
          <option>Reminder Sent</option>
          <option>Reminder – No Response</option>
          <option>Review Completed</option>
          <option>Follow-up Required (One More Reminder)</option>
        </select>
      )
    },
    {
      key: "orderStatus",
      label: "Order Status",
      render: r => (
        <select
          className={`table-status status-${String(r.orderStatus || "Pending").toLowerCase()}`}
          value={r.orderStatus || "Pending"}
          onChange={e => updateStatus(r, { orderStatus: e.target.value })}
        >
          <option>Pending</option>
          <option>Processing</option>
          <option>Completed</option>
          <option>Cancelled</option>
        </select>
      )
    },
    { key: "date", label: "Date", render: r => formatDate(r.date) }
  ];

  return (
    <div>
      <div className="page-heading">
        <h1>{showArchive ? "Incoming Archive" : "Incoming Orders"}</h1>
        <div className="heading-actions">
          {!showArchive && <button className="primary" onClick={openCreate}>Create</button>}
          <button className="secondary" title={showArchive ? "Back to Incoming" : "Open Incoming Archive"} onClick={() => setShowArchive(current => !current)}>{showArchive ? "Back" : "🗄 Archive"}</button>
          {showArchive && <button className="danger-button" disabled={!selected.length} onClick={bulkHardDelete}>Delete Permanently ({selected.length})</button>}
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {showForm && <div className="form-overlay" role="dialog" aria-modal="true">
      <form className="entry-form modal-form" onSubmit={submit}>
        <div className="modal-heading"><h2>{editing ? "Edit Incoming Order" : "Create Incoming Order"}</h2><button type="button" className="secondary" onClick={closeForm}>Close</button></div>
        <label className="form-field"><span>Order No.</span><input required value={form.orderNo} onChange={e => setForm({...form, orderNo: e.target.value})} /></label>
        <label className="form-field"><span>Customer Name</span><input required value={form.customerName} onChange={e => setForm({...form, customerName: e.target.value})} /></label>
        <label className="form-field"><span>Customer Email</span><input required type="email" value={form.customerEmail} onChange={e => setForm({...form, customerEmail: e.target.value})} /></label>
        <label className="form-field"><span>Reference Number</span><input required value={form.referenceNumber} onChange={e => setForm({...form, referenceNumber: e.target.value})} /></label>
        <label className="form-field"><span>Reference URL</span><input type="url" value={form.referenceUrl} onChange={e => setForm({...form, referenceUrl: e.target.value})} /></label>
        <label className="form-field"><span>Price</span><input required type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} /></label>
        <label className="form-field"><span>Material</span><input required value={form.material} onChange={e => setForm({...form, material: e.target.value})} /></label>
        <label className="form-field">
          <span>Order Status</span>
          <select value={form.orderStatus} onChange={e => setForm({...form, orderStatus: e.target.value})}><option>Pending</option><option>Processing</option><option>Completed</option><option>Cancelled</option></select>
        </label>
        <label className="form-field">
          <span>Review Status</span>
          <select value={form.reviewStatus} onChange={e => setForm({...form, reviewStatus: e.target.value})}>
            <option>Pending</option>
            <option>Reminder Sent</option>
            <option>Reminder – No Response</option>
            <option>Review Completed</option>
            <option>Follow-up Required (One More Reminder)</option>
          </select>
        </label>
        <label className="form-field"><span>Material Rate</span><input required type="number" min="0" step="0.01" value={form.materialRate} onChange={e => setForm({...form, materialRate: e.target.value})} /></label>
        <label className="form-field"><span>Date</span><input required type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></label>
        <button className="primary" type="submit">{editing ? "Update order" : "Add order"}</button>
        {editing && <button type="button" onClick={closeForm}>Cancel</button>}
      </form>
      </div>}
      {costTarget && <div className="form-overlay" role="dialog" aria-modal="true">
        <form className="entry-form modal-form cost-modal" onSubmit={submitCost}>
          <div className="modal-heading"><h2>Add Cost</h2><button type="button" className="secondary" onClick={() => setCostTarget(null)}>Close</button></div>
          <label className="form-field"><span>Cost Amount</span><input required type="number" min="0" step="0.01" value={costAmount} onChange={e => setCostAmount(e.target.value)} /></label>
          <button className="primary" type="submit">Save Cost</button>
        </form>
      </div>}
      {detailTarget && <div className="form-overlay" role="dialog" aria-modal="true">
        <div className="detail-modal">
          <div className="modal-heading"><h2>Incoming Order Details</h2><button type="button" className="secondary" onClick={() => setDetailTarget(null)}>Close</button></div>
          <div className="detail-grid">
            <div><span>Order No.</span><strong>{detailTarget.orderNo}</strong></div>
            <div><span>Customer Name</span><strong>{detailTarget.customerName}</strong></div>
            <div><span>Customer Email</span><strong>{detailTarget.customerEmail}</strong></div>
            <div><span>Reference Number</span><strong>{detailTarget.referenceNumber}</strong></div>
            <div><span>Reference URL</span><strong>{detailTarget.referenceUrl ? <a href={detailTarget.referenceUrl} target="_blank" rel="noreferrer">Open</a> : "-"}</strong></div>
            <div><span>Price</span><strong>{money(detailTarget.price)}</strong></div>
            <div><span>Material</span><strong>{detailTarget.material}</strong></div>
            <div><span>Cost</span><strong>{money(detailTarget.cost)}</strong></div>
            <div><span>Profit</span><strong>{money(detailTarget.profit)}</strong></div>
            <div><span>Material Rate</span><strong>{money(detailTarget.materialRate)}</strong></div>
            <div><span>Review Status</span><strong>{detailTarget.reviewStatus}</strong></div>
            <div><span>Order Status</span><strong>{detailTarget.orderStatus}</strong></div>
            <div><span>Date</span><strong>{formatDate(detailTarget.date)}</strong></div>
          </div>
        </div>
      </div>}
      <div className="filter-bar">
        <label className="form-field"><span>Order No.</span><input value={filters.orderNo} onChange={e => setFilters({...filters, orderNo: e.target.value})} placeholder="Search order" /></label>
        <label className="form-field"><span>From Date</span><input type="date" value={filters.dateFrom} onChange={e => setFilters({...filters, dateFrom: e.target.value})} /></label>
        <label className="form-field"><span>To Date</span><input type="date" value={filters.dateTo} onChange={e => setFilters({...filters, dateTo: e.target.value})} /></label>
        <label className="form-field">
          <span>Order Status</span>
          <select value={filters.orderStatus} onChange={e => setFilters({...filters, orderStatus: e.target.value})}>
            <option value="">All Statuses</option>
            <option>Pending</option><option>Processing</option><option>Completed</option><option>Cancelled</option>
          </select>
        </label>
        <label className="form-field">
          <span>Review Status</span>
          <select value={filters.reviewStatus} onChange={e => setFilters({...filters, reviewStatus: e.target.value})}>
            <option value="">All Review Statuses</option>
            <option>Pending</option><option>Reminder Sent</option><option>Reminder – No Response</option><option>Review Completed</option><option>Follow-up Required (One More Reminder)</option>
          </select>
        </label>
        <button className="secondary clear-filter" type="button" onClick={clearFilters}>Clear Filters</button>
      </div>
      <DataTable
        columns={showArchive ? [{ key: "select", label: "Select", render: r => <input type="checkbox" checked={selected.includes(r._id)} onChange={() => toggleSelected(r._id)} /> }, ...columns] : columns}
        rows={filteredRows}
        actions={showArchive
          ? row => <button onClick={() => restore(row)}>Restore</button>
          : row => <><button className="icon-button" title="View details" onClick={() => setDetailTarget(row)}>👁</button><button onClick={() => { edit(row); setShowForm(true); }}>Edit</button><button onClick={() => { setCostTarget(row); setCostAmount(row.cost || ""); }}>Add Cost</button><button className="icon-button" title="Archive" onClick={() => remove(row)}>🗄</button></>}
      />
    </div>
  );
}
