import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Projects } from '../lib/api';

export default function ProjectList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    Projects.list()
      .then(setItems)
      .catch((e) => setErr(e.response?.data?.message || e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (err) return <p className="text-sm text-red-600">{err}</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Projects</h1>
        <Link to="/projects/new" className="btn-primary">New project</Link>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No projects yet. Create one to get started.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((p) => (
            <li key={p._id} className="card p-4 hover:shadow-md transition">
              <Link to={`/projects/${p._id}`} className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{p.name}</span>
                  <span className="badge bg-slate-100 text-slate-700">{p.status}</span>
                </div>
                <div className="text-xs text-slate-500 truncate">{p.url}</div>
                <div className="text-xs text-slate-400">{(p.keywords || []).slice(0, 5).join(' · ')}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
