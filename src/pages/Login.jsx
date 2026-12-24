import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { request } from "../api";

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  if (localStorage.getItem("token")) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await request(`/auth/${mode}`, { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand">Money Manager</div>
        <h1>{mode === "login" ? "Welcome back" : "Create account"}</h1>
        {error && <div className="error">{error}</div>}
        <label>Email<input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></label>
        <label>Password<input type="password" required minLength={6} value={form.password} onChange={e => setForm({...form, password: e.target.value})} /></label>
        <button className="primary" type="submit">{mode === "login" ? "Log in" : "Register"}</button>
        <button className="link" type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Create an account" : "Already have an account?"}
        </button>
      </form>
    </div>
  );
}
