const STAGE_STYLES = {
  Applied: "bg-slate-100 text-slate-700 border-slate-200",
  Screening: "bg-sky-50 text-sky-700 border-sky-200",
  Interview: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Offer: "bg-amber-50 text-amber-700 border-amber-200",
  Hired: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function StageBadge({ stage, className = "" }) {
  const style = STAGE_STYLES[stage] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {stage}
    </span>
  );
}
