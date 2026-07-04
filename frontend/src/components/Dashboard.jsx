import { useMemo, useState } from "react";
import IncidentCard from "./IncidentCard";
import ActionPlanModal from "./ActionPlanModal";

export default function Dashboard({ reports, isAdmin, onPrioritize, title }) {
  const [selected, setSelected] = useState(null);

  const counts = useMemo(() => {
    const c = { critical: 0, high: 0, medium: 0, low: 0, active: 0 };
    for (const r of reports) {
      const sev = r.result?.severity?.toLowerCase();
      if (sev && c[sev] !== undefined) c[sev] += 1;
      if (r.status === "queued" || r.status === "running") c.active += 1;
    }
    return c;
  }, [reports]);

  return (
    <div>
      <div className="dash-header">
        <div className="section-label" style={{ marginBottom: 0 }}>
          {title || "Live Incident Board"}
        </div>
        <div className="stat-row">
          <Stat label="Active" value={counts.active} />
          <Stat label="Critical" value={counts.critical} />
          <Stat label="High" value={counts.high} />
          <Stat label="Medium" value={counts.medium} />
          <Stat label="Low" value={counts.low} />
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="empty-state">
          {isAdmin
            ? "No incidents yet — waiting for citizen reports to come in."
            : "You haven't submitted any reports yet — use the form to report an incident."}
        </div>
      ) : (
        <div className="incident-list">
          {reports.map((r) => (
            <IncidentCard
              key={r.id}
              report={r}
              onOpen={setSelected}
              isAdmin={isAdmin}
              onPrioritize={onPrioritize}
            />
          ))}
        </div>
      )}

      <ActionPlanModal report={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
