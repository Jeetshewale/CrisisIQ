import { useEffect, useState } from "react";
import ReportForm from "../components/ReportForm";
import Dashboard from "../components/Dashboard";
import { listMyReports, getReport } from "../api";

export default function PublicDashboardPage() {
  const [reports, setReports] = useState([]);

  useEffect(() => {
    listMyReports()
      .then(setReports)
      .catch((err) => console.error("Failed to load your reports:", err));
  }, []);

  function handleSubmitted(report) {
    setReports((prev) => [report, ...prev]);
  }

  // Live updates pushed from the backend over the shared websocket (see App.jsx).
  // Only refresh reports that are already ours -- ignore updates for other users'
  // incidents rather than trying to fetch them (which would 403 anyway).
  useEffect(() => {
    function onUpdate(e) {
      const { report_id } = e.detail || {};
      setReports((prev) => {
        if (!prev.some((r) => r.id === report_id)) return prev;
        getReport(report_id)
          .then((fresh) => {
            setReports((cur) => cur.map((r) => (r.id === fresh.id ? fresh : r)));
          })
          .catch(() => {});
        return prev;
      });
    }
    window.addEventListener("crisisiq:report-update", onUpdate);
    return () => window.removeEventListener("crisisiq:report-update", onUpdate);
  }, []);

  return (
    <main className="main">
      <div className="panel left">
        <ReportForm onSubmitted={handleSubmitted} />
      </div>
      <div className="panel">
        <Dashboard reports={reports} isAdmin={false} title="My Reports" />
      </div>
    </main>
  );
}
