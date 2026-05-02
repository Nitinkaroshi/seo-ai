import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Opportunities, Content } from '../lib/api';
import { ScoreBadge, StatusBadge } from '../components/ScoreBadge.jsx';

const KINDS = [
  { kind: 'action_plan', label: 'Action plan' },
  { kind: 'outreach_email', label: 'Outreach email' },
  { kind: 'directory_description', label: 'Directory description' },
  { kind: 'anchor_texts', label: 'Anchor texts' },
];

export default function OpportunityDetail() {
  const { id, oid } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    try {
      const d = await Opportunities.get(id, oid);
      setData(d);
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    }
  }
  useEffect(() => { load(); /* eslint-disable-line */ }, [oid]);

  async function generate(kind) {
    setBusy(kind); setErr('');
    try {
      await Content.generate(id, oid, kind);
      // Backend processes async; poll once after a short delay.
      setTimeout(load, 2500);
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setBusy(''); }
  }

  async function complete() {
    if (!confirm('Mark this opportunity as completed?')) return;
    await Opportunities.complete(id, oid, { completedBy: 'me' });
    load();
  }

  if (err) return <p className="text-sm text-red-600">{err}</p>;
  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;

  const o = data.opportunity;
  const ap = o.actionPlan || {};

  return (
    <div className="space-y-4">
      <Link to={`/projects/${id}`} className="text-xs text-indigo-600 hover:underline">&larr; Back to dashboard</Link>

      <div className="card p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold truncate">{o.domain}</h1>
            <a href={o.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline break-all">{o.url}</a>
            {o.submissionUrl && o.submissionUrl !== o.url && (
              <p className="text-xs mt-1">Submission URL: <a href={o.submissionUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline break-all">{o.submissionUrl}</a></p>
            )}
            <div className="flex flex-wrap gap-1 mt-2">
              <span className="badge bg-slate-100 text-slate-700">{o.type}</span>
              <StatusBadge status={o.status} />
              <ScoreBadge label="DA" value={o.domainAuthority} kind="da" />
              <ScoreBadge label="Rel" value={o.relevanceScore} kind="rel" />
              <ScoreBadge label="Spam" value={o.spamRisk} kind="spam" />
              <ScoreBadge label="Priority" value={o.priorityScore} kind="pri" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {o.status !== 'completed' && (
              <button onClick={complete} className="btn-primary">Mark completed</button>
            )}
          </div>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-2">Generate content</h2>
        <div className="flex flex-wrap gap-2">
          {KINDS.map(({ kind, label }) => (
            <button key={kind} onClick={() => generate(kind)} disabled={busy === kind} className="btn-secondary">
              {busy === kind ? '…' : label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-2">Generation runs asynchronously; refresh in a few seconds to see results below.</p>
      </div>

      {ap.submissionSteps && ap.submissionSteps.length > 0 && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Action plan</h2>
            <span className="text-xs text-slate-500">~{ap.estimatedTimeMinutes} min</span>
          </div>
          <ol className="list-decimal list-inside text-sm space-y-1">
            {ap.submissionSteps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
          {ap.prefilledContent && (
            <div>
              <h3 className="label">Prefilled content</h3>
              <pre className="text-xs whitespace-pre-wrap bg-slate-50 p-3 rounded">{ap.prefilledContent}</pre>
            </div>
          )}
          {ap.anchorText && (
            <div className="text-sm">
              <span className="label inline">Recommended anchor:</span>
              <code className="bg-slate-100 px-2 py-0.5 rounded ml-2">{ap.anchorText}</code>
            </div>
          )}
        </div>
      )}

      {data.content && data.content.length > 0 && (
        <div className="card p-4 space-y-3">
          <h2 className="font-semibold">Generated content</h2>
          {data.content.map((c) => (
            <div key={c._id} className="border-t pt-3 first:border-t-0 first:pt-0">
              <div className="flex items-center justify-between">
                <span className="badge bg-indigo-100 text-indigo-800">{c.kind}</span>
                <span className="text-xs text-slate-500">{c.provider} · {c.status}</span>
              </div>
              {c.subject && <p className="text-sm mt-1"><strong>Subject:</strong> {c.subject}</p>}
              {c.body && <pre className="text-xs whitespace-pre-wrap bg-slate-50 p-3 rounded mt-2">{c.body}</pre>}
              {c.anchorTexts?.length > 0 && (
                <ul className="text-xs list-disc list-inside mt-2">
                  {c.anchorTexts.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
