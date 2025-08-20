import { Route, Routes } from "react-router";
import { Login } from "./pages/auth/Login";
import { Register } from "./pages/auth/Register";

export function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </>
  );
}
