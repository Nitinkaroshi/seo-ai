import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Opportunities } from '../lib/api';
import { StatusBadge } from '../components/ScoreBadge.jsx';

const STATUSES = ['', 'pending', 'in_progress', 'in_outreach', 'completed', 'won', 'lost', 'rejected'];

export default function ExecutionTracker() {
  const { id } = useParams();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function load() {
    setLoading(true); setErr('');
    try {
      const res = await Opportunities.list(id, {
        ...(status ? { status } : {}),
        applyDefaults: false,
        limit: 200,
      });
      setItems(res.items);
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); /* eslint-disable-line */ }, [id, status]);

  async function complete(oid) {
    await Opportunities.complete(id, oid, { completedBy: 'me' });
    load();
  }
  async function setOpStatus(oid, newStatus) {
    await Opportunities.updateStatus(id, oid, newStatus);
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Execution tracker</h1>
        <Link to={`/projects/${id}`} className="btn-secondary">Back to project</Link>
      </div>

      <div className="card p-4 flex gap-3 items-end">
        <div>
          <label className="label">Filter by status</label>
          <select className="input w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s || 'all'}</option>)}
          </select>
        </div>
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}
      {loading ? <p className="text-sm text-slate-500">Loading…</p> : (
        <table className="w-full card overflow-hidden text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left p-3">Domain</th>
              <th className="text-left p-3">Type</th>
              <th className="text-left p-3">Priority</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Completed</th>
              <th className="text-right p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-slate-100">
                <td className="p-3">
                  <Link to={`/projects/${id}/opportunities/${o.id}`} className="text-indigo-600 hover:underline">{o.domain}</Link>
                </td>
                <td className="p-3">{o.type}</td>
                <td className="p-3">{o.priorityScore}</td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-xs text-slate-500">{o.completedAt ? new Date(o.completedAt).toLocaleString() : '—'}</td>
                <td className="p-3 text-right">
                  {o.status !== 'completed' ? (
                    <div className="inline-flex gap-2">
                      <button onClick={() => setOpStatus(o.id, 'in_progress')} className="btn-ghost">In progress</button>
                      <button onClick={() => complete(o.id)} className="btn-primary">Complete</button>
                    </div>
                  ) : (
                    <span className="text-xs text-emerald-700">Done</span>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">No opportunities match this filter.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
