import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StageBadge from "../components/StageBadge";

export default function AlertsPage() {
  const { refreshStalledCount } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/applications/alerts/stalled");
      setAlerts(res.data?.data?.alerts || []);
      await refreshStalledCount();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load stalled alerts."
      );
    } finally {
      setLoading(false);
    }
  }, [refreshStalledCount]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleDismiss = async (id) => {
    try {
      await api.patch(`/applications/${id}/dismiss-alert`);
      await loadAlerts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to dismiss alert.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Stalled Application Alerts
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Applications sitting in the same active stage for more than 10 days.
          Dismissed alerts reappear if the candidate advances and stalls again.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-24 bg-white rounded-xl border border-slate-200"
            />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-slate-700 font-medium">
            All caught up — no stalled applications right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((app) => (
            <div
              key={app._id}
              className="bg-white rounded-xl border border-rose-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <Link
                    to={`/applications/${app._id}`}
                    className="text-base font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    {app.candidateName}
                  </Link>
                  <StageBadge stage={app.stage} />
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    {app.daysInStage} days in stage
                  </span>
                </div>
                <p className="text-sm text-slate-600">
                  {app.jobId?.title} ({app.jobId?.department}) · {app.email}
                </p>
                <p className="text-xs text-slate-500">
                  Interviewers:{" "}
                  {app.interviewers?.length
                    ? app.interviewers.map((i) => i.name).join(", ")
                    : "Unassigned"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/applications/${app._id}`}
                  className="px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
                >
                  Review
                </Link>
                <button
                  onClick={() => handleDismiss(app._id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
