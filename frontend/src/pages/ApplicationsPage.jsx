import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StageBadge from "../components/StageBadge";

const STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected"];
const SOURCES = ["LinkedIn", "Referral", "Company Site", "Job Board", "Agency", "Other"];

export default function ApplicationsPage() {
  const { user, refreshStalledCount } = useAuth();
  const isRecruiter = user?.role === "recruiter";

  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Query state
  const [search, setSearch] = useState("");
  const [jobId, setJobId] = useState("");
  const [stage, setStage] = useState("");
  const [source, setSource] = useState("");
  const [sortBy, setSortBy] = useState("appliedAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Bulk selection & results
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Add Application modal
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    candidateName: "",
    email: "",
    jobId: "",
    source: "LinkedIn",
    notes: "",
  });
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await api.get("/jobs");
      setJobs(res.data?.data || []);
    } catch {
      // ignore
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit,
        sortBy,
        sortOrder,
      };
      if (search.trim()) params.search = search.trim();
      if (jobId) params.jobId = jobId;
      if (stage) params.stage = stage;
      if (source) params.source = source;

      const res = await api.get("/applications", { params });
      const data = res.data?.data;
      setApplications(data?.applications || []);
      setTotal(data?.total || 0);
      setTotalPages(data?.totalPages || 1);
      setSelectedIds([]);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, search, jobId, stage, source]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const t = setTimeout(fetchApplications, 200);
    return () => clearTimeout(t);
  }, [fetchApplications]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === applications.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(applications.map((a) => a._id));
    }
  };

  const handleBulkAdvance = async () => {
    if (selectedIds.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await api.post("/applications/bulk-advance", {
        applicationIds: selectedIds,
      });
      setBulkResult({ action: "Bulk Advance", ...res.data?.data });
      await fetchApplications();
      if (isRecruiter) refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Bulk advance failed.");
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkReject = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await api.post("/applications/bulk-reject", {
        applicationIds: selectedIds,
        reason: rejectReason,
      });
      setRejectModalOpen(false);
      setRejectReason("");
      setBulkResult({ action: "Bulk Reject", ...res.data?.data });
      await fetchApplications();
      if (isRecruiter) refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Bulk reject failed.");
    } finally {
      setBulkLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get("/applications/export-csv", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "pipeline-snapshot.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Failed to export CSV.");
    }
  };

  const handleCreateApplication = async (e) => {
    e.preventDefault();
    setAddError("");
    if (!addForm.candidateName.trim() || !addForm.email.trim() || !addForm.jobId) {
      setAddError("Candidate name, email, and job opening are required.");
      return;
    }
    setAdding(true);
    try {
      await api.post("/applications", addForm);
      setAddOpen(false);
      setAddForm({
        candidateName: "",
        email: "",
        jobId: "",
        source: "LinkedIn",
        notes: "",
      });
      setPage(1);
      await fetchApplications();
    } catch (err) {
      setAddError(
        err.response?.data?.message || "Failed to create application."
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isRecruiter ? "Candidates" : "My Assigned Candidates"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {total} matching {total === 1 ? "application" : "applications"}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          {isRecruiter && (
            <button
              onClick={() => {
                setAddError("");
                setAddForm((f) => ({
                  ...f,
                  jobId: f.jobId || jobs.find((j) => j.status === "Open")?._id || jobs[0]?._id || "",
                }));
                setAddOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Candidate
            </button>
          )}
        </div>
      </div>

      {/* Search, Filters & Sorting */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Job Openings</option>
            {jobs.map((j) => (
              <option key={j._id} value={j._id}>
                {j.title}
              </option>
            ))}
          </select>

          <select
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Sources</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="appliedAt">Applied Date</option>
              <option value="stage">Stage</option>
              <option value="updatedAt">Last Updated</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="desc">Newest / Desc</option>
              <option value="asc">Oldest / Asc</option>
            </select>
          </div>

          {(search || jobId || stage || source) && (
            <button
              onClick={() => {
                setSearch("");
                setJobId("");
                setStage("");
                setSource("");
                setPage(1);
              }}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {isRecruiter && selectedIds.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium text-indigo-900">
            {selectedIds.length} candidate{selectedIds.length > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleBulkAdvance}
              disabled={bulkLoading}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {bulkLoading ? "Processing..." : "Bulk Advance"}
            </button>
            <button
              onClick={() => setRejectModalOpen(true)}
              disabled={bulkLoading}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Bulk Reject
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            No matching applications found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  {isRecruiter && (
                    <th className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={
                          applications.length > 0 &&
                          selectedIds.length === applications.length
                        }
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                    </th>
                  )}
                  <th className="px-4 py-3 font-medium">Candidate</th>
                  <th className="px-4 py-3 font-medium">Job Opening</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Interviewers</th>
                  <th className="px-4 py-3 font-medium">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50">
                    {isRecruiter && (
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(app._id)}
                          onChange={() => toggleSelect(app._id)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                      </td>
                    )}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/applications/${app._id}`}
                          className="font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          {app.candidateName}
                        </Link>
                        {app.isStalled && (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200"
                            title={`In stage for ${app.daysInStage} days`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {app.daysInStage}d
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 block">
                        {app.email}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {app.jobId?.title || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <StageBadge stage={app.stage} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{app.source}</td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {app.interviewers?.length
                        ? app.interviewers.map((i) => i.name).join(", ")
                        : "Unassigned"}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > 0 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm text-slate-600">
            <span>
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Reject Reason Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Bulk Reject {selectedIds.length} Candidates
              </h2>
              <button
                onClick={() => setRejectModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBulkReject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Rejection Reason (optional)
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Recorded in each candidate's immutable timeline..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkLoading}
                  className="px-4 py-2 text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                >
                  Confirm Bulk Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Result Report Modal */}
      {bulkResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {bulkResult.action} Report
              </h2>
              <button
                onClick={() => setBulkResult(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <p className="text-xs text-emerald-700 font-medium">Succeeded</p>
                <p className="text-2xl font-bold text-emerald-800">
                  {bulkResult.summary?.succeededCount ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                <p className="text-xs text-rose-700 font-medium">Refused</p>
                <p className="text-2xl font-bold text-rose-800">
                  {bulkResult.summary?.failedCount ?? 0}
                </p>
              </div>
            </div>

            {bulkResult.succeeded?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Updated Candidates
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {bulkResult.succeeded.map((s) => (
                    <li
                      key={s.applicationId}
                      className="flex items-center gap-2 text-emerald-800 bg-emerald-50/60 px-3 py-2 rounded-lg"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong>{s.candidateName}</strong>: {s.oldStage} →{" "}
                        {s.newStage}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {bulkResult.failed?.length > 0 && (
              <div className="mb-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Refused Candidates
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {bulkResult.failed.map((f) => (
                    <li
                      key={f.applicationId}
                      className="flex items-start gap-2 text-rose-800 bg-rose-50/70 px-3 py-2 rounded-lg"
                    >
                      <XCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                      <span>
                        <strong>{f.candidateName}</strong>: {f.reason}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setBulkResult(null)}
                className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Add New Candidate
              </h2>
              <button
                onClick={() => setAddOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreateApplication} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Job Opening
                </label>
                <select
                  value={addForm.jobId}
                  onChange={(e) =>
                    setAddForm({ ...addForm, jobId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  required
                >
                  <option value="">Select a job opening</option>
                  {jobs.map((j) => (
                    <option key={j._id} value={j._id}>
                      {j.title} ({j.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  value={addForm.candidateName}
                  onChange={(e) =>
                    setAddForm({ ...addForm, candidateName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) =>
                    setAddForm({ ...addForm, email: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Source
                </label>
                <select
                  value={addForm.source}
                  onChange={(e) =>
                    setAddForm({ ...addForm, source: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={addForm.notes}
                  onChange={(e) =>
                    setAddForm({ ...addForm, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg cursor-pointer"
                >
                  {adding ? "Saving..." : "Add Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
