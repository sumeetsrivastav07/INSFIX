import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";
import { checkBackendHealth } from "./services/healthService";

function Dashboard() {
  const [backendStatus, setBackendStatus] = useState("Checking...");

  useEffect(() => {
    checkBackendHealth()
      .then(() => setBackendStatus("Connected"))
      .catch(() => setBackendStatus("Disconnected"));
  }, []);
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 px-8 py-5">
        <h1 className="text-2xl font-bold text-blue-500">
          INSFIX
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          AI-Based Behavioral Threat Detection System
        </p>
      </header>

      <main className="p-8">
        <h2 className="text-xl font-semibold">Security Overview</h2>
        <p className="mt-2 text-slate-400">
          Welcome to the INSFIX Security Dashboard.
        </p>
        <p className="mt-4 text-sm">
          Backend Status:{" "}
          <span className="font-semibold text-green-400">
            {backendStatus}
          </span>
        </p>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <h1 className="text-2xl font-bold">404 — Page Not Found</h1>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;