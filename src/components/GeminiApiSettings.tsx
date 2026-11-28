import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { apiFetch, getApiBaseUrl, setApiBaseUrl } from '../utils/apiClient';
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Trash2, X } from 'lucide-react';

interface GeminiApiSettingsProps {
  open: boolean;
  onClose: () => void;
}

interface ConnectionStatus {
  connected: boolean;
  managedBy: 'device' | 'server' | null;
}

export function GeminiApiSettings({ open, onClose }: GeminiApiSettingsProps) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [connected, setConnected] = useState(false);
  const [managedBy, setManagedBy] = useState<ConnectionStatus['managedBy']>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setChecking(true);
    setError(null);
    setNotice(null);
    apiFetch('/api/settings/gemini-key', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Connection status unavailable.');
        if (active) {
          setConnected(Boolean(data.connected));
          setManagedBy(data.managedBy ?? null);
          setEditing(!data.connected);
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Connection status unavailable.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setApiKey('');
      setShowKey(false);
      setEditing(false);
    }
  }, [open]);

  const connect = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !apiKey.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await apiFetch('/api/settings/gemini-key', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gemini API connection failed.');
      setApiKey('');
      setConnected(true);
      setManagedBy('device');
      setEditing(false);
      setNotice('Gemini connected. API key hidden and saved securely on this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gemini API connection failed.');
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await apiFetch('/api/settings/gemini-key', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not disconnect API key.');
      setConnected(Boolean(data.connected));
      setManagedBy(data.connected ? 'server' : null);
      setEditing(!data.connected);
      setApiKey('');
      setNotice(data.connected
        ? 'Device key removed. Server administrator key remains connected.'
        : 'Gemini API disconnected from this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not disconnect API key.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="gemini-settings-title" className="glass-panel premium-enter w-full max-w-lg rounded-2xl border border-slate-200 p-5 shadow-2xl dark:border-slate-700 sm:p-6">
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"><KeyRound className="h-5 w-5" /></span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">Secure API connection</p>
              <h2 id="gemini-settings-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Gemini API Settings</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">Connect once to use AI chat, PDF quiz and mock generation.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close settings" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </header>

        {checking ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Checking connection…</div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${connected ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900 dark:bg-emerald-950/40' : 'border-amber-200 bg-amber-50/80 dark:border-amber-900 dark:bg-amber-950/40'}`}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className={`h-5 w-5 ${connected ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`} />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{connected ? 'Gemini connected' : 'No API key connected'}</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">{connected ? (managedBy === 'device' ? 'Saved securely in an HttpOnly cookie on this device' : 'Using the server environment key') : 'Connect your Google AI Studio key below'}</p>
                </div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${connected ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'}`}>{connected ? 'ACTIVE' : 'OFFLINE'}</span>
            </div>

            {connected && !editing ? (
              <div className="rounded-xl border border-slate-200 bg-white/75 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">API key is hidden</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">The saved key is never sent back to this screen, never put in chat history, and is not stored in app localStorage. It remains connected in this browser until you replace it, disconnect it, clear browser cookies, or it expires after one year.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setEditing(true); setNotice(null); setError(null); }} className="min-h-9 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800">Replace API key</button>
                  {managedBy === 'device' && <button type="button" onClick={() => void disconnect()} disabled={busy} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"><Trash2 className="h-3.5 w-3.5" /> Disconnect</button>}
                </div>
              </div>
            ) : (
              <form onSubmit={connect} className="space-y-3">
                <label htmlFor="gemini-api-key" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">Google Gemini API key</label>
                <div className="relative">
                  <input id="gemini-api-key" name="apiKey" type={showKey ? 'text' : 'password'} autoComplete="new-password" spellCheck={false} value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Paste your Gemini API key" className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-12 font-mono text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                  <button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? 'Hide API key' : 'Show API key'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">{showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">একবার Connect হলে input খালি হয়ে যাবে। Key server-এর HttpOnly, Secure (HTTPS), SameSite cookie-তে রাখা হবে; page refresh করলেও আবার key দিতে হবে না।</p>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={busy || apiKey.trim().length < 20} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} {busy ? 'Testing and connecting…' : 'Connect & Hide Key'}</button>
                  {connected && <button type="button" onClick={() => { setEditing(false); setApiKey(''); }} className="min-h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Cancel</button>}
                </div>
              </form>
            )}
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
            {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
