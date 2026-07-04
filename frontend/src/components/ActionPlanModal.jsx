export default function ActionPlanModal({ report, onClose }) {
  if (!report) return null;
  const plan = report.result || {};

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ×
        </button>

        <div className="section-label">
          Action Plan — {plan.report_id || report.id}
        </div>

        {report.status !== "completed" && (
          <p className="incident-text">
            Status: <strong>{report.status}</strong>
            {report.status === "running" && " — agents are still working on this incident."}
            {report.error_message && ` — ${report.error_message}`}
          </p>
        )}

        {report.status === "completed" && (
          <>
            <Row label="Summary" value={plan.incident_summary} />
            <Row
              label="Classification"
              value={`${plan.incident_type || "—"} · Severity: ${plan.severity || "—"} · Priority ${plan.priority_rank ?? "—"}`}
            />
            {plan.location && (
              <Row
                label="Location"
                value={`${plan.location.address || "—"} (${plan.location.lat ?? "?"}, ${plan.location.lng ?? "?"})`}
              />
            )}
            <Row label="Dispatch recommendation" value={plan.dispatch_recommendation} />

            {Array.isArray(plan.resources_to_deploy) && plan.resources_to_deploy.length > 0 && (
              <div className="plan-row">
                <div className="plan-label">Resources to deploy</div>
                <ul className="plan-list">
                  {plan.resources_to_deploy.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(plan.protocol_steps) && plan.protocol_steps.length > 0 && (
              <div className="plan-row">
                <div className="plan-label">Protocol steps (RAG Policy Agent)</div>
                <ul className="plan-list">
                  {plan.protocol_steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(plan.source_citations) && plan.source_citations.length > 0 && (
              <div className="plan-row">
                <div className="plan-label">Policy sources cited</div>
                <ul className="plan-list">
                  {plan.source_citations.map((c, i) => (
                    <li key={i}>
                      {typeof c === "string" ? c : `${c.doc_title || "Source"} — ${c.section || ""}`}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.priority_override && (
              <Row
                label="Admin override"
                value={`Manually set to P${report.priority_override} by ${report.prioritized_by || "admin"}${
                  report.prioritized_note ? ` — "${report.prioritized_note}"` : ""
                }`}
              />
            )}

            {Array.isArray(plan.warnings) && plan.warnings.length > 0 && (
              <div className="plan-row">
                <div className="plan-label">Warnings</div>
                <ul className="plan-list">
                  {plan.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(plan.human_review_flags) && plan.human_review_flags.length > 0 && (
              <div className="plan-row">
                <div className="plan-label">Human review flags</div>
                <ul className="plan-list">
                  {plan.human_review_flags.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            <Row
              label="Estimated response time"
              value={
                plan.estimated_response_time_minutes != null
                  ? `${plan.estimated_response_time_minutes} min`
                  : "—"
              }
            />
            <Row
              label="Overall confidence"
              value={plan.overall_confidence != null ? plan.overall_confidence : "—"}
            />
            <Row label="Generated at" value={plan.generated_at} />
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="plan-row">
      <div className="plan-label">{label}</div>
      <div className="plan-value">{value}</div>
    </div>
  );
}
