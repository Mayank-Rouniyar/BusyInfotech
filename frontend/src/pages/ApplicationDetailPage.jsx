import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  RotateCcw,
  Calendar,
  MessageSquare,
  AlertTriangle,
  Pencil,
  UserCheck,
  X,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import StageBadge from "../components/StageBadge";

const PIPELINE_STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired"];

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const { user, refreshStalledCount } = useAuth();
  const isRecruiter = user?.role === "recruiter";

  const [application, setApplication] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [interviewersList, setInterviewersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  // Panel selection
  const [selectedInterviewers, setSelectedInterviewers] = useState([]);
  const [savingPanel, setSavingPanel] = useState(false);

  // Feedback
  const [feedback, setFeedback] = useState("");
  const [postingFeedback, setPostingFeedback] = useState(false);

  // Modals
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    candidateName: "",
    email: "",
    source: "",
    notes: "",
  });

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    scheduledAt: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/applications/${id}`);
      const data = res.data?.data;
      setApplication(data.application);
      setTimeline(data.timeline || []);
      setInterviews(data.interviews || []);
      setSelectedInterviewers(
        (data.application?.interviewers || []).map((i) => i._id)
      );
      setEditForm({
        candidateName: data.application.candidateName,
        email: data.application.email,
        source: data.application.source,
        notes: data.application.notes || "",
      });

      if (isRecruiter) {
        const usersRes = await api.get("/users/all-users", {
          params: { role: "interviewer" },
        });
        setInterviewersList(
          (usersRes.data?.data || []).filter((u) => u.isActive !== false)
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load application details."
      );
    } finally {
      setLoading(false);
    }
  }, [id, isRecruiter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdvance = async () => {
    setActionMsg("");
    setError("");
    try {
      const res = await api.patch(`/applications/${id}/stage`, {});
      setActionMsg(res.data?.message || "Application advanced.");
      await loadData();
      if (isRecruiter) refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Could not advance stage.");
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.patch(`/applications/${id}/reject`, { reason: rejectReason });
      setRejectOpen(false);
      setRejectReason("");
      setActionMsg("Application marked as Rejected.");
      await loadData();
      if (isRecruiter) refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Could not reject application.");
    }
  };

  const handleReinstate = async () => {
    setError("");
    try {
      const res = await api.patch(`/applications/${id}/reinstate`, {});
      setActionMsg(res.data?.message || "Application reinstated.");
      await loadData();
      if (isRecruiter) refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Could not reinstate application.");
    }
  };

  const handleSavePanel = async () => {
    setSavingPanel(true);
    setError("");
    try {
      await api.patch(`/applications/${id}/interviewers`, {
        interviewerIds: selectedInterviewers,
      });
      setActionMsg("Interview panel updated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update panel.");
    } finally {
      setSavingPanel(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.patch(`/applications/${id}`, editForm);
      setEditOpen(false);
      setActionMsg("Candidate details updated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update candidate.");
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/interviews", {
        applicationId: id,
        scheduledAt: scheduleForm.scheduledAt,
        notes: scheduleForm.notes,
      });
      setScheduleOpen(false);
      setScheduleForm({ scheduledAt: "", notes: "" });
      setActionMsg("Interview scheduled.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to schedule interview.");
    }
  };

  const handleInterviewStatus = async (interviewId, status) => {
    try {
      await api.patch(`/interviews/${interviewId}`, { status });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update interview.");
    }
  };

  const handlePostFeedback = async (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setPostingFeedback(true);
    setError("");
    try {
      await api.post(`/applications/${id}/feedback`, { message: feedback });
      setFeedback("");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post feedback.");
    } finally {
      setPostingFeedback(false);
    }
  };

  const handleDismissAlert = async () => {
    try {
      await api.patch(`/applications/${id}/dismiss-alert`);
      setActionMsg("Stalled alert dismissed for this stage.");
      await loadData();
      refreshStalledCount();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to dismiss alert.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-40 bg-white rounded-xl border border-slate-200" />
        <div className="h-64 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="space-y-4">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Candidates
        </Link>
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error || "Application not found."}
        </div>
      </div>
    );
  }

  const currentIdx = PIPELINE_STAGES.indexOf(application.stage);
  const nextStage =
    currentIdx >= 0 && currentIdx < PIPELINE_STAGES.length - 1
      ? PIPELINE_STAGES[currentIdx + 1]
      : null;

  return (
    <div className="space-y-6">
      <Link
        to="/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Candidates
      </Link>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {actionMsg}
        </div>
      )}

      {/* Stalled Alert Banner */}
      {isRecruiter && application.isAlertActive && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              This application has been in <strong>{application.stage}</strong>{" "}
              for <strong>{application.daysInStage} days</strong>.
            </span>
          </div>
          <button
            onClick={handleDismissAlert}
            className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-medium rounded-lg cursor-pointer shrink-0"
          >
            Dismiss Alert
          </button>
        </div>
      )}

      {/* Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">
                {application.candidateName}
              </h1>
              <StageBadge stage={application.stage} />
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {application.email} · Source: {application.source} · Applied{" "}
              {new Date(application.appliedAt).toLocaleDateString()}
            </p>
            <p className="text-sm font-medium text-slate-700 mt-1">
              Opening:{" "}
              {isRecruiter ? (
                <Link
                  to={`/jobs/${application.jobId?._id}`}
                  className="text-indigo-600 hover:underline"
                >
                  {application.jobId?.title}
                </Link>
              ) : (
                application.jobId?.title
              )}{" "}
              ({application.jobId?.department})
            </p>
            {application.notes && (
              <p className="text-sm text-slate-600 mt-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                {application.notes}
              </p>
            )}
          </div>

          {isRecruiter && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
              >
                <Pencil className="w-4 h-4" /> Edit
              </button>

              {application.stage !== "Rejected" && (
                <button
                  onClick={() => setScheduleOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
                >
                  <Calendar className="w-4 h-4" /> Schedule Interview
                </button>
              )}

              {nextStage && (
                <button
                  onClick={handleAdvance}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  Advance to {nextStage}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {application.stage !== "Rejected" ? (
                <button
                  onClick={() => setRejectOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  <Ban className="w-4 h-4" /> Reject
                </button>
              ) : (
                application.previousStage && (
                  <button
                    onClick={handleReinstate}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reinstate to {application.previousStage}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* Pipeline Stepper */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {PIPELINE_STAGES.map((st, idx) => {
              const isCurrent = application.stage === st;
              const isPassed =
                application.stage !== "Rejected" && currentIdx > idx;
              return (
                <div key={st} className="flex items-center gap-2 flex-1 min-w-[100px]">
                  <div
                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold text-center border ${
                      isCurrent
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : isPassed
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-50 text-slate-400 border-slate-200"
                    }`}
                  >
                    {st}
                  </div>
                  {idx < PIPELINE_STAGES.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
          {application.stage === "Rejected" && (
            <p className="text-xs text-rose-600 font-medium mt-2">
              Halted at Rejected (was in {application.previousStage || "Unknown"}).
            </p>
          )}
        </div>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Timeline & Feedback */}
        <div className="lg:col-span-2 space-y-6">
          {/* Add Feedback */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              Add Interview Feedback
            </h2>
            <form onSubmit={handlePostFeedback} className="space-y-3">
              <textarea
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share structured feedback (immutable once posted)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingFeedback}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  {postingFeedback ? "Posting..." : "Submit Feedback"}
                </button>
              </div>
            </form>
          </div>

          {/* Immutable Timeline */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Application Timeline
              </h2>
              <span className="text-xs text-slate-400">
                Immutable audit log
              </span>
            </div>

            <div className="space-y-4">
              {timeline.map((ev) => (
                <div
                  key={ev._id}
                  className="relative pl-6 pb-4 border-l-2 border-slate-200 last:pb-0"
                >
                  <span
                    className={`w-3 h-3 rounded-full absolute -left-[7px] top-1 ${
                      ev.type === "REJECTED"
                        ? "bg-rose-500"
                        : ev.type === "REINSTATED"
                        ? "bg-emerald-500"
                        : ev.type === "FEEDBACK_ADDED"
                        ? "bg-amber-500"
                        : "bg-indigo-500"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {ev.type.replace(/_/g, " ")}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {ev.oldStage && ev.newStage && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <StageBadge stage={ev.oldStage} />
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <StageBadge stage={ev.newStage} />
                    </div>
                  )}

                  {ev.message && (
                    <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-line">
                      {ev.message}
                    </p>
                  )}

                  <p className="text-xs text-slate-400 mt-1">
                    By {ev.performedBy?.name || "System"} (
                    {ev.performedBy?.role || "user"})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Panel & Scheduled Interviews */}
        <div className="space-y-6">
          {/* Interview Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              Interview Panel
            </h2>

            {isRecruiter ? (
              <div className="space-y-3">
                {interviewersList.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No active interviewers available.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {interviewersList.map((iv) => (
                      <label
                        key={iv._id}
                        className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={selectedInterviewers.includes(iv._id)}
                          onChange={() =>
                            setSelectedInterviewers((prev) =>
                              prev.includes(iv._id)
                                ? prev.filter((x) => x !== iv._id)
                                : [...prev, iv._id]
                            )
                          }
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {iv.name}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {iv.email}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
                <button
                  onClick={handleSavePanel}
                  disabled={savingPanel}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  {savingPanel ? "Saving..." : "Save Interview Panel"}
                </button>
              </div>
            ) : (
              <ul className="space-y-2 text-sm">
                {(application.interviewers || []).map((iv) => (
                  <li key={iv._id} className="text-slate-700">
                    {iv.name}{" "}
                    <span className="text-xs text-slate-400">({iv.email})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Scheduled Interviews */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Interviews ({interviews.length})
            </h2>

            {interviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No interviews scheduled yet.
              </p>
            ) : (
              <div className="space-y-3">
                {interviews.map((iv) => (
                  <div
                    key={iv._id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {new Date(iv.scheduledAt).toLocaleString()}
                      </span>
                      {isRecruiter ? (
                        <select
                          value={iv.status}
                          onChange={(e) =>
                            handleInterviewStatus(iv._id, e.target.value)
                          }
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 font-medium">
                          {iv.status}
                        </span>
                      )}
                    </div>
                    {iv.notes && (
                      <p className="text-xs text-slate-600">{iv.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {rejectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Reject Application
              </h2>
              <button
                onClick={() => setRejectOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Reason (optional)
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Recorded in the immutable timeline..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Candidate Details
              </h2>
              <button
                onClick={() => setEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Candidate Name
                </label>
                <input
                  type="text"
                  value={editForm.candidateName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, candidateName: e.target.value })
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
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Source
                </label>
                <input
                  type="text"
                  value={editForm.source}
                  onChange={(e) =>
                    setEditForm({ ...editForm, source: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={editForm.notes}
                  onChange={(e) =>
                    setEditForm({ ...editForm, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {scheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Schedule Interview
              </h2>
              <button
                onClick={() => setScheduleOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduleForm.scheduledAt}
                  onChange={(e) =>
                    setScheduleForm({
                      ...scheduleForm,
                      scheduledAt: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes / Focus Area
                </label>
                <textarea
                  rows={3}
                  value={scheduleForm.notes}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, notes: e.target.value })
                  }
                  placeholder="e.g. System design + culture fit"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer"
                >
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
