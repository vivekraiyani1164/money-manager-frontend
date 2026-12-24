import { useEffect, useMemo, useState } from "react";

export default function DataTable({ columns, rows, actions }) {
  const [sort, setSort] = useState({ key: null, direction: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const sortedRows = useMemo(() => {
    if (!sort.key) return rows;

    const column = columns.find(item => item.key === sort.key);
    return [...rows].sort((left, right) => {
      const leftValue = column?.sortValue ? column.sortValue(left) : left[sort.key];
      const rightValue = column?.sortValue ? column.sortValue(right) : right[sort.key];

      if (leftValue == null && rightValue == null) return 0;
      if (leftValue == null) return 1;
      if (rightValue == null) return -1;

      let comparison;
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        comparison = leftValue - rightValue;
      } else {
        comparison = String(leftValue).localeCompare(String(rightValue), undefined, {
          numeric: true,
          sensitivity: "base"
        });
      }
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [columns, rows, sort]);

  function toggleSort(key) {
    setSort(current => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc"
    }));
  }

  useEffect(() => setPage(1), [rows, pageSize, sort]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map(column => (
              <th key={column.key} aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
                <button className="sort-button" type="button" onClick={() => toggleSort(column.key)}>
                  <span>{column.label}</span>
                  <span className={`sort-icon ${sort.key === column.key ? "active" : ""}`}>
                    {sort.key === column.key ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}
                  </span>
                </button>
              </th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr><td className="empty" colSpan={columns.length + (actions ? 1 : 0)}>No records found</td></tr>
          ) : pagedRows.map(row => (
            <tr key={row._id} className={row.isDeleted ? "deleted" : ""}>
              {columns.map(c => <td key={c.key}>{c.render ? c.render(row) : String(row[c.key] ?? "")}</td>)}
              {actions && <td className="actions">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {sortedRows.length > 0 && (
      <div className="pagination">
        <label>
          <span>Rows per page</span>
          <select value={pageSize} onChange={e => setPageSize(Number(e.target.value))}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
        <span>{(safePage - 1) * pageSize + 1}-{Math.min(safePage * pageSize, sortedRows.length)} of {sortedRows.length}</span>
        <button type="button" className="secondary" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>Previous</button>
        <button type="button" className="secondary" disabled={safePage === pageCount} onClick={() => setPage(safePage + 1)}>Next</button>
      </div>
    )}
    </>
  );
}
