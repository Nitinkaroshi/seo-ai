import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Projects, Opportunities } from '../lib/api';
import { ScoreBadge, StatusBadge } from '../components/ScoreBadge.jsx';

const TYPE_OPTS = ['', 'directory', 'guest_post', 'forum', 'blog_comment', 'resource_page'];

export default function ProjectDashboard() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [data, setData] = useState({ items: [], total: 0, appliedFilters: {} });
  const [filters, setFilters] = useState({ type: '', minScore: 0, applyDefaults: true });
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [err, setErr] = useState('');

  async function load() {
    setLoading(true); setErr('');
    try {
      const [p, list] = await Promise.all([
        Projects.get(id),
        Opportunities.list(id, {
          ...(filters.type ? { type: filters.type } : {}),
          minScore: filters.minScore,
          applyDefaults: filters.applyDefaults,
          limit: 100,
        }),
      ]);
      setProject(p);
      setData(list);
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); /* eslint-disable-line */ }, [id, filters.type, filters.minScore, filters.applyDefaults]);

  async function runAnalyze() {
    setAnalyzing(true);
    try {
      await Projects.analyze(id);
      setTimeout(load, 1500);
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setAnalyzing(false); }
  }

  if (loading && !project) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div className="space-y-4">
      {err && <p className="text-sm text-red-600">{err}</p>}
      {project && (
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold">{project.name}</h1>
            <p className="text-xs text-slate-500">{project.url}</p>
            <p className="text-xs text-slate-400">{(project.keywords || []).join(' · ')}</p>
          </div>
          <div className="flex gap-2">
            <Link to={`/projects/${id}/tracker`} className="btn-secondary">Execution tracker</Link>
            <button onClick={runAnalyze} disabled={analyzing} className="btn-primary">
              {analyzing ? 'Queued…' : 'Run analysis'}
            </button>
          </div>
        </div>
      )}

      <div className="card p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Type</label>
          <select className="input w-44" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
            {TYPE_OPTS.map((t) => <option key={t} value={t}>{t || 'all'}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Min priority score</label>
          <input className="input w-32" type="number" min={0} max={100} value={filters.minScore}
            onChange={(e) => setFilters((f) => ({ ...f, minScore: Number(e.target.value) || 0 }))} />
        </div>
        <label className="text-xs text-slate-600 inline-flex items-center gap-2">
          <input type="checkbox" checked={filters.applyDefaults}
            onChange={(e) => setFilters((f) => ({ ...f, applyDefaults: e.target.checked }))} />
          Apply quality thresholds (DA / spam / relevance)
        </label>
      </div>

      <div className="text-sm text-slate-600">{data.total} opportunities</div>

      <ul className="space-y-2">
        {data.items.map((o) => (
          <li key={o.id} className="card p-4 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge bg-slate-100 text-slate-700">{o.type}</span>
                <StatusBadge status={o.status} />
                <span className="text-sm font-medium truncate">{o.domain}</span>
              </div>
              <a href={o.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline truncate block">
                {o.url}
              </a>
              {o.title && <p className="text-sm text-slate-700 mt-1 line-clamp-1">{o.title}</p>}
              <div className="flex flex-wrap gap-1 mt-2">
                <ScoreBadge label="DA" value={o.domainAuthority} kind="da" />
                <ScoreBadge label="Rel" value={o.relevanceScore} kind="rel" />
                <ScoreBadge label="Spam" value={o.spamRisk} kind="spam" />
                <ScoreBadge label="Priority" value={o.priorityScore} kind="pri" />
              </div>
            </div>
            <Link to={`/projects/${id}/opportunities/${o.id}`} className="btn-secondary self-center">Open</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
