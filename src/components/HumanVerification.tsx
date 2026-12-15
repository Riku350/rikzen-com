import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export interface SpamChallengeState {
  question: string;
  token: string;
  answer: string;
  honeypot: string;
}

interface HumanVerificationProps {
  onChange: (state: SpamChallengeState) => void;
  resetSignal?: number;
}

export function HumanVerification({ onChange, resetSignal = 0 }: HumanVerificationProps) {
  const [question, setQuestion] = useState('Loading check...');
  const [token, setToken] = useState('');
  const [answer, setAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/spam-challenge');
      const data = await res.json();
      if (res.ok && data.token) {
        setQuestion(data.question);
        setToken(data.token);
        setAnswer('');
        onChange({ question: data.question, token: data.token, answer: '', honeypot: '' });
      }
    } catch {
      setQuestion('Verification unavailable. Click refresh.');
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  useEffect(() => {
    void loadChallenge();
  }, [loadChallenge, resetSignal]);

  const handleAnswerChange = (val: string) => {
    const numeric = val.replace(/[^\d]/g, '').slice(0, 3);
    setAnswer(numeric);
    onChange({ question, token, answer: numeric, honeypot });
  };

  const handleHoneypotChange = (val: string) => {
    setHoneypot(val);
    onChange({ question, token, answer, honeypot: val });
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="rkz-company-site">Leave this field blank</label>
        <input
          id="rkz-company-site"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => handleHoneypotChange(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Quick Check:</span>
          <span className="font-semibold text-blue-700 tabular-nums">{question}</span>
        </div>
        <button
          type="button"
          onClick={() => void loadChallenge()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
          aria-label="Refresh verification question"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          New question
        </button>
      </div>

      <div className="mt-3">
        <input
          type="text"
          inputMode="numeric"
          required
          value={answer}
          onChange={(e) => handleAnswerChange(e.target.value)}
          placeholder="Enter answer"
          aria-label="Human verification answer"
          className="w-full sm:w-44 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
        />
      </div>
    </div>
  );
}

export async function verifyHumanChallenge(challenge: SpamChallengeState): Promise<void> {
  const res = await fetch('/api/verify-submission', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: challenge.token,
      answer: challenge.answer,
      website: challenge.honeypot,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.verified) {
    throw new Error(data.error || 'Verification failed. Please try again.');
  }
}
