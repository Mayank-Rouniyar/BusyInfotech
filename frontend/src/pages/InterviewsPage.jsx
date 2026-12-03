import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StageBadge from "../components/StageBadge";

export default function InterviewsPage() {
  const { user } = useAuth();
  const isRecruiter = user?.role === "recruiter";

  const [interviews, setInterviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await api.get("/interviews", { params });
      setInterviews(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load interviews.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/interviews/${id}`, { status });
      await loadInterviews();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update interview.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Interviews</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isRecruiter
              ? "All scheduled, completed, and cancelled interviews."
              : "Upcoming and past interviews for your assigned candidates."}
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-white rounded-xl border border-slate-200"
            />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No interviews found.
        </div>
      ) : (
        <div className="space-y-3">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Link
                    to={`/applications/${iv.applicationId?._id}`}
                    className="text-base font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    {iv.applicationId?.candidateName || "Candidate"}
                  </Link>
                  {iv.applicationId?.stage && (
                    <StageBadge stage={iv.applicationId.stage} />
                  )}
                </div>
                <p className="text-sm text-slate-600">
                  {iv.applicationId?.jobId?.title} (
                  {iv.applicationId?.jobId?.department})
                </p>
                <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(iv.scheduledAt).toLocaleDateString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(iv.scheduledAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span>
                    Panel:{" "}
                    {iv.applicationId?.interviewers?.length
                      ? iv.applicationId.interviewers
                          .map((u) => u.name)
                          .join(", ")
                      : "Unassigned"}
                  </span>
                </div>
                {iv.notes && (
                  <p className="text-xs text-slate-500 pt-1">{iv.notes}</p>
                )}
              </div>

              <div className="shrink-0">
                {isRecruiter ? (
                  <select
                    value={iv.status}
                    onChange={(e) => handleStatusChange(iv._id, e.target.value)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                ) : (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      iv.status === "Scheduled"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : iv.status === "Completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {iv.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
