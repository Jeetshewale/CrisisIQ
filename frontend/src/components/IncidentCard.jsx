const PRIORITY_LABEL = { 1: "P1 · Critical", 2: "P2 · High", 3: "P3 · Medium", 4: "P4 · Low" };

function severityFromReport(report) {
  const sev = report.result?.severity;
  if (!sev) return null;
  return sev.toLowerCase();
}

export default function IncidentCard({ report, onOpen, isAdmin, onPrioritize }) {
  const severity = severityFromReport(report);
  const sevClass = severity ? `sev-${severity}` : "sev-low";

  return (
    <div className={`incident-card ${sevClass}`}>
      <div onClick={() => onOpen(report)} style={{ cursor: "pointer" }}>
        <div className="incident-top">
          <span className="incident-id">#{report.id.slice(0, 8)}</span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {report.priority_override && (
              <span className="badge priority-badge">{PRIORITY_LABEL[report.priority_override]}</span>
            )}
            {severity && <span className={`badge sev-${severity}`}>{severity}</span>}
            <span className={`badge status-${report.status}`}>{report.status}</span>
          </div>
        </div>
        <div className="incident-text">
          {report.result?.incident_summary || report.raw_report}
        </div>
        <div className="incident-meta">
          {report.result?.incident_type ? `${report.result.incident_type} · ` : ""}
          {new Date(report.created_at).toLocaleString()}
        </div>
      </div>

      {isAdmin && (
        <div className="incident-actions">
          {[1, 2, 3, 4].map((p) => (
            <button
              key={p}
              className={`prioritize-btn p${p} ${report.priority_override === p ? "active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onPrioritize?.(report, p);
              }}
              title={`Set priority to ${PRIORITY_LABEL[p]}`}
            >
              P{p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
