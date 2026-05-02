import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Projects } from '../lib/api';

export default function CreateProject() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', url: '', keywordsRaw: '',
    industry: '', location: '',
    preferredProvider: 'openai',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const keywords = form.keywordsRaw
        .split(',').map((s) => s.trim()).filter(Boolean);
      const project = await Projects.create({
        name: form.name,
        url: form.url,
        keywords,
        industry: form.industry,
        location: form.location,
        preferredProvider: form.preferredProvider,
      });
      navigate(`/projects/${project._id}`);
    } catch (e2) {
      setErr(e2.response?.data?.message || e2.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="card p-6 max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Create Project</h1>
      <div>
        <label className="label">Project name</label>
        <input className="input" required value={form.name} onChange={set('name')} />
      </div>
      <div>
        <label className="label">Website URL</label>
        <input className="input" required type="url" placeholder="https://acme.com" value={form.url} onChange={set('url')} />
      </div>
      <div>
        <label className="label">Target keywords (comma-separated)</label>
        <input className="input" placeholder="ai writing, content automation" value={form.keywordsRaw} onChange={set('keywordsRaw')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Industry</label>
          <input className="input" value={form.industry} onChange={set('industry')} />
        </div>
        <div>
          <label className="label">Location</label>
          <input className="input" value={form.location} onChange={set('location')} />
        </div>
      </div>
      <div>
        <label className="label">Preferred AI provider</label>
        <select className="input" value={form.preferredProvider} onChange={set('preferredProvider')}>
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
          <option value="gemini">Gemini</option>
        </select>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="btn-primary">{busy ? 'Creating…' : 'Create project'}</button>
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
      </div>
    </form>
  );
}
