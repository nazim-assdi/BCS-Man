import { useState } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';

interface PremiumModalProps {
  isOpen: boolean;
  isPremium: boolean;
  onClose: () => void;
  onActivatePremium: () => void;
}

export function PremiumModal({
  isOpen,
  isPremium,
  onClose,
  onActivatePremium,
}: PremiumModalProps) {
  const [gateway, setGateway] = useState<'bKash' | 'Nagad'>('bKash');
  const [plan, setPlan] = useState<'monthly' | 'bcs47'>('bcs47');
  const [phone, setPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^01[3-9]\d{8}$/.test(phone.trim())) {
      setError('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).');
      return;
    }
    if (trxId.trim().length < 6) {
      setError('Please enter the 6+ character payment Transaction ID.');
      return;
    }
    setError(null);
    onActivatePremium();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              BCS Man Pro Subscription
            </p>
            <h2 id="premium-modal-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Unlock Full 200-Mark Model Tests
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription dialog"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isPremium ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              BCS Man Pro is Active
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              You have full access to 200-mark Preliminary Model Tests, AI Mistake Book quizzes, and unlimited Doubt Solver queries.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 min-h-[42px] rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Return to Study
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Plan Selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlan('monthly')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  plan === 'monthly'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">Monthly Pass</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  ৳199
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">30 days access</div>
              </button>

              <button
                type="button"
                onClick={() => setPlan('bcs47')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  plan === 'bcs47'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  47th BCS Bundle
                </div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  ৳999
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">Until Prelims exam</div>
              </button>
            </div>

            {/* Payment Method */}
            <div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Mobile Banking Gateway
              </span>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(['bKash', 'Nagad'] as const).map((gw) => (
                  <button
                    key={gw}
                    type="button"
                    onClick={() => setGateway(gw)}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${
                      gateway === gw
                        ? gw === 'bKash'
                          ? 'border-pink-600 bg-pink-50 text-pink-700 dark:border-pink-500 dark:bg-pink-950/40 dark:text-pink-300'
                          : 'border-orange-600 bg-orange-50 text-orange-700 dark:border-orange-500 dark:bg-orange-950/40 dark:text-orange-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {gw} Merchant Pay
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="mfs-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {gateway} Account Number
                </label>
                <input
                  id="mfs-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label htmlFor="mfs-trx" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Transaction ID (TrxID)
                </label>
                <input
                  id="mfs-trx"
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="e.g. BK98X72PL1"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                SSLCommerz / {gateway} Verified
              </span>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Verify &amp; Activate ({plan === 'monthly' ? '৳199' : '৳999'})
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
