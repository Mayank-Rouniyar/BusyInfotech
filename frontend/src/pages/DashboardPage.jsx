import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Users,
  Calendar,
  Award,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StageBadge from "../components/StageBadge";

export default function DashboardPage() {
  const { user, refreshStalledCount } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/dashboard/stats");
        setStats(res.data?.data);
        if (user?.role === "recruiter") {
          refreshStalledCount();
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load dashboard analytics."
        );
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, [user?.role, refreshStalledCount]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
        <div className="h-64 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  const { headline, byStage = [], byJob = [], weeklyApplications = [] } = stats || {};
  const maxStageCount = Math.max(1, ...byStage.map((s) => s.count));
  const maxWeeklyCount = Math.max(1, ...weeklyApplications.map((w) => w.count));
  const isRecruiter = user?.role === "recruiter";

  const cards = [
    {
      label: isRecruiter ? "Open Positions" : "Assigned Open Roles",
      value: headline?.openPositions ?? 0,
      icon: Briefcase,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: isRecruiter ? "Active Applications" : "My Active Candidates",
      value: headline?.activeApplications ?? 0,
      icon: Users,
      color: "text-sky-600 bg-sky-50",
    },
    {
      label: "Interviews This Week",
      value: headline?.interviewsThisWeek ?? 0,
      icon: Calendar,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Hires This Month",
      value: headline?.hiresThisMonth ?? 0,
      icon: Award,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isRecruiter
              ? "Overview of open positions, pipeline health, and hiring velocity."
              : "Overview of candidates assigned to your interview panel."}
          </p>
        </div>
        {isRecruiter && headline?.stalledCount > 0 && (
          <Link
            to="/alerts"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium hover:bg-rose-100 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {headline.stalledCount} stalled{" "}
              {headline.stalledCount === 1 ? "application" : "applications"} (&gt;10 days)
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Headline KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
            </div>
            <div className={`p-3 rounded-xl ${color}`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        ))}
      </div>

      {/* Breakdowns: By Stage & By Job Opening */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Applications by Stage
          </h2>
          <div className="space-y-3">
            {byStage.map(({ stage, count }) => {
              const pct = Math.round((count / maxStageCount) * 100);
              return (
                <div key={stage} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <StageBadge stage={stage} />
                    <span className="font-semibold text-slate-700">{count}</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        stage === "Rejected"
                          ? "bg-rose-400"
                          : stage === "Hired"
                          ? "bg-emerald-500"
                          : "bg-indigo-500"
                      }`}
                      style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Applications by Job Opening
            </h2>
            {isRecruiter && (
              <Link
                to="/jobs"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Manage jobs →
              </Link>
            )}
          </div>
          {byJob.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No active job applications yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {byJob.map((job) => (
                <div
                  key={job.jobId}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    {isRecruiter ? (
                      <Link
                        to={`/jobs/${job.jobId}`}
                        className="text-sm font-medium text-slate-900 hover:text-indigo-600 truncate block"
                      >
                        {job.title}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {job.title}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      {job.department} ·{" "}
                      <span
                        className={
                          job.status === "Open"
                            ? "text-emerald-600 font-medium"
                            : "text-slate-500"
                        }
                      >
                        {job.status}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold">
                    {job.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekly Applications Over Last Quarter */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Applications Received per Week (Last Quarter)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              13-week rolling window
            </p>
          </div>
        </div>

        <div className="h-52 flex items-end gap-2 sm:gap-3 pt-6">
          {weeklyApplications.map((w) => {
            const heightPct = Math.round((w.count / maxWeeklyCount) * 100);
            return (
              <div
                key={w.weekStart}
                className="flex-1 flex flex-col items-center h-full justify-end group"
              >
                <span className="text-xs font-semibold text-slate-700 mb-1">
                  {w.count > 0 ? w.count : ""}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-t-md transition-all min-h-[4px]"
                    style={{
                      height: `${w.count > 0 ? Math.max(8, heightPct) : 3}%`,
                      opacity: w.count > 0 ? 1 : 0.2,
                    }}
                    title={`${w.weekLabel}: ${w.count} applications`}
                  />
                </div>
                <span className="text-[10px] sm:text-xs text-slate-500 mt-2 truncate max-w-full">
                  {w.weekLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
