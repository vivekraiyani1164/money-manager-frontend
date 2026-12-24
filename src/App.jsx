import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Incoming from "./pages/Incoming";
import Outgoing from "./pages/Outgoing";
import ReceivePayment from "./pages/ReceivePayment";

function Protected({ children }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/incoming" element={<Incoming />} />
        <Route path="/outgoing" element={<Outgoing />} />
        <Route path="/payments" element={<ReceivePayment />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
