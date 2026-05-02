import { useEffect, useState } from 'react';
import { Billing } from '../lib/api';

export default function BillingPage() {
  const [status, setStatus] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    Billing.status().then(setStatus).catch((e) => setErr(e.response?.data?.message || e.message));
  }, []);

  async function upgrade(plan) {
    setBusy(plan); setErr('');
    try {
      const { url } = await Billing.checkout(plan);
      window.location.href = url;
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setBusy(''); }
  }

  async function manage() {
    setBusy('portal'); setErr('');
    try {
      const { url } = await Billing.portal();
      window.location.href = url;
    } catch (e) {
      setErr(e.response?.data?.message || e.message);
    } finally { setBusy(''); }
  }

  if (!status && !err) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Billing</h1>
      {err && <p className="text-sm text-red-600">{err}</p>}

      {status && (
        <div className="card p-4 space-y-2">
          <div className="text-sm">
            <span className="text-slate-500">Current plan:</span>{' '}
            <span className="font-medium uppercase">{status.plan}</span>
            {status.subscriptionStatus && (
              <span className="ml-2 badge bg-slate-100 text-slate-700">{status.subscriptionStatus}</span>
            )}
          </div>
          <div className="text-xs text-slate-600">
            Limits: {status.limits.maxProjects} projects · {status.limits.maxAiCallsPerMonth} AI calls/month
          </div>
          <div className="text-xs text-slate-600">
            Usage this month: {status.usage.aiCalls || 0} AI calls · {status.usage.projectsCreated || 0} projects created
          </div>
          {status.subscriptionRenewsAt && (
            <div className="text-xs text-slate-500">
              Renews: {new Date(status.subscriptionRenewsAt).toLocaleDateString()}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card p-5">
          <h2 className="font-semibold">Pro — $39/mo</h2>
          <ul className="text-sm text-slate-600 space-y-1 mt-2">
            <li>5 projects</li><li>2,000 AI calls / month</li><li>All agents</li>
          </ul>
          <button disabled={busy === 'pro'} onClick={() => upgrade('pro')} className="btn-primary mt-3 w-full justify-center">
            {busy === 'pro' ? '…' : 'Upgrade to Pro'}
          </button>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold">Team — $129/mo</h2>
          <ul className="text-sm text-slate-600 space-y-1 mt-2">
            <li>Unlimited projects</li><li>10,000 AI calls / month</li><li>Webhooks + API access</li>
          </ul>
          <button disabled={busy === 'team'} onClick={() => upgrade('team')} className="btn-primary mt-3 w-full justify-center">
            {busy === 'team' ? '…' : 'Upgrade to Team'}
          </button>
        </div>
      </div>

      {status?.plan !== 'free' && (
        <button onClick={manage} disabled={busy === 'portal'} className="btn-secondary">
          {busy === 'portal' ? '…' : 'Manage subscription'}
        </button>
      )}
    </div>
  );
}
