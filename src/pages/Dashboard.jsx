import { useEffect, useState } from "react";
import { request } from "../api";

const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value || 0);

export default function Dashboard() {
  const [summary, setSummary] = useState({});
  useEffect(() => { request("/summary").then(setSummary).catch(console.error); }, []);
  const cards = [
    ["Total revenue", money(summary.revenue), "revenue"],
    ["Profit", money(summary.profit), "profit"],
    ["Outgoing cost", money(summary.outgoing), "outgoing"],
    ["Payments received", money(summary.received), "received"]
  ];
  return (
    <div>
      <h1>Dashboard</h1>
      <div className="cards">{cards.map(([label, value, cls]) => (
        <div
          className={`card dashboard-card dashboard-card-${cls}`}
          key={cls}
          style={
            cls === "profit"
              ? { background: "#f1faf4", borderColor: "#d8eddf" }
              : cls === "outgoing"
              ? { background: "#fff5f5", borderColor: "#f3dddd" }
              : cls === "received"
                ? { background: "#f2f8fd", borderColor: "#dbeaf7" }
                : undefined
          }
        >
          <span style={
            cls === "profit"
              ? { color: "#4f8061" }
              : cls === "outgoing"
              ? { color: "#a64d4d" }
              : cls === "received"
                ? { color: "#65859a" }
                : undefined
          }>{label}</span>
          <strong style={
            cls === "profit"
              ? { color: "#16a34a" }
              : cls === "outgoing"
              ? { color: "#dc2626" }
              : cls === "received"
                ? { color: "#2563eb" }
                : undefined
          }>{value}</strong>
        </div>
      ))}</div>
    </div>
  );
}
