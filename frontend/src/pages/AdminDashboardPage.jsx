import { useEffect, useState } from "react";
import Dashboard from "../components/Dashboard";
import MapView from "../components/MapView";
import { listReports, getMapPins, prioritizeReport, getReport } from "../api";

export default function AdminDashboardPage() {
  const [reports, setReports] = useState([]);
  const [pins, setPins] = useState([]);
  const [view, setView] = useState("list"); // "list" | "map"

  function refreshAll() {
    listReports()
      .then(setReports)
      .catch((err) => console.error("Failed to load reports:", err));
    getMapPins()
      .then(setPins)
      .catch((err) => console.error("Failed to load map pins:", err));
  }

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    function onUpdate(e) {
      const { report_id } = e.detail || {};
      if (!report_id) return;
      getReport(report_id)
        .then((fresh) => {
          setReports((prev) =>
            prev.some((r) => r.id === fresh.id)
              ? prev.map((r) => (r.id === fresh.id ? fresh : r))
              : [fresh, ...prev]
          );
        })
        .catch(() => {});
      getMapPins().then(setPins).catch(() => {});
    }
    window.addEventListener("crisisiq:report-update", onUpdate);
    return () => window.removeEventListener("crisisiq:report-update", onUpdate);
  }, []);

  async function handlePrioritize(report, priorityLevel) {
    try {
      const updated = await prioritizeReport(report.id, priorityLevel, "");
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      getMapPins().then(setPins).catch(() => {});
    } catch (err) {
      alert(`Failed to prioritize: ${err.message}`);
    }
  }

  return (
    <main className="main admin-main">
      <div className="panel full">
        <div className="view-toggle">
          <button
            className={`toggle-btn ${view === "list" ? "active" : ""}`}
            onClick={() => setView("list")}
          >
            Incident List
          </button>
          <button
            className={`toggle-btn ${view === "map" ? "active" : ""}`}
            onClick={() => setView("map")}
          >
            Live Map
          </button>
        </div>

        {view === "list" ? (
          <Dashboard
            reports={reports}
            isAdmin
            onPrioritize={handlePrioritize}
            title="Admin Incident Console"
          />
        ) : (
          <MapView pins={pins} isAdmin />
        )}
      </div>
    </main>
  );
}
