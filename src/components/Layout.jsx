import { NavLink, Outlet, useNavigate } from "react-router-dom";

export default function Layout() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Money Manager</div>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          <NavLink to="/incoming">Incoming</NavLink>
          <NavLink to="/outgoing">Outgoing</NavLink>
          <NavLink to="/payments">Receive Payment</NavLink>
        </nav>
        <button className="logout" onClick={logout}>Log out</button>
      </aside>
      <main>
        <header className="topbar">
          <span>Finance workspace</span>
          <strong>{user.email}</strong>
        </header>
        <div className="content"><Outlet /></div>
      </main>
    </div>
  );
}
