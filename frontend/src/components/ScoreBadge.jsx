export function ScoreBadge({ label, value, kind = 'da' }) {
  const palette = {
    da: value >= 70 ? 'bg-emerald-100 text-emerald-800' : value >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700',
    rel: value >= 70 ? 'bg-indigo-100 text-indigo-800' : value >= 40 ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-700',
    spam: value >= 70 ? 'bg-red-100 text-red-800' : value >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800',
    pri: value >= 70 ? 'bg-violet-100 text-violet-800' : value >= 40 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700',
  }[kind] || 'bg-slate-100 text-slate-700';

  return (
    <span className={`badge ${palette}`} title={label}>
      <span className="opacity-70 mr-1">{label}</span>
      <span className="font-semibold">{value ?? '–'}</span>
    </span>
  );
}

export function StatusBadge({ status }) {
  const palette = {
    discovered: 'bg-slate-100 text-slate-700',
    classified: 'bg-blue-100 text-blue-800',
    pending: 'bg-amber-100 text-amber-800',
    in_progress: 'bg-sky-100 text-sky-800',
    in_outreach: 'bg-indigo-100 text-indigo-800',
    completed: 'bg-emerald-100 text-emerald-800',
    won: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-800',
    lost: 'bg-red-100 text-red-800',
    shortlisted: 'bg-violet-100 text-violet-800',
  }[status] || 'bg-slate-100 text-slate-700';
  return <span className={`badge ${palette}`}>{status}</span>;
}
