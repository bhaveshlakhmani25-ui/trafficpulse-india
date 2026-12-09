'use client';

import React, { useState } from 'react';
import { useCityContext } from '../../lib/contexts/CityContext';
import { buildRiskBrief } from '../../lib/copilot/riskBrief';
import { Icon } from '../ui/FigmaShared';
import { speak, useSpeechSupported } from '../../lib/voice/speech';
import type { CopilotResponse } from '../../lib/copilot/ask';

interface Turn { question: string; answer: string; source: CopilotResponse['source'] }

const SUGGESTIONS = ['Which roads are riskiest right now?', 'Is it safe in this weather?', 'Any active accidents?', 'क्या सबसे खतरनाक सड़क कौन सी है?'];
const SOURCE_LABEL: Record<CopilotResponse['source'], string> = {
  claude: 'AI · grounded in risk model',
  offline: 'Rule-based · grounded in risk model',
  'offline-fallback': 'Rule-based (AI unreachable)',
};

export default function CopilotPanel() {
  const { mobilityState } = useCityContext();
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const canSpeak = useSpeechSupported();

  const ask = async (q: string) => {
    if (!mobilityState || !q.trim() || busy) return;
    setBusy(true);
    setQuestion('');
    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: q, brief: buildRiskBrief(mobilityState) }),
      });
      const data: CopilotResponse = res.ok ? await res.json() : { answer: 'Sorry, I could not answer that. Try a shorter question.', source: 'offline-fallback' };
      setTurns(t => [{ question: q, ...data }, ...t]);
    } catch {
      setTurns(t => [{ question: q, answer: 'No connection to the Co-Pilot service.', source: 'offline-fallback' }, ...t]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full bg-[var(--tp-bg)]">
      <div className="p-4 flex flex-col gap-3 border-b border-[var(--tp-border)]">
        <p className="text-[12px] text-[var(--tp-text-muted)] font-medium">
          Ask about road risk in plain English or Hindi. Answers use only the current risk model, never guesses.
        </p>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); ask(question); }}>
          <input
            value={question}
            onChange={e => setQuestion(e.target.value)}
            maxLength={300}
            placeholder="Is Ring Road safe at night?"
            aria-label="Ask the Co-Pilot"
            className="flex-1 rounded-none border border-[var(--tp-border)] bg-[var(--tp-surface)] px-3 py-2 text-[13px] text-[var(--tp-text-primary)] outline-none focus:border-[var(--tp-accent)]"
          />
          <button type="submit" disabled={busy || !mobilityState} className="button px-3 text-[12px] font-bold disabled:opacity-50">
            {busy ? '…' : 'Ask'}
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => ask(s)} disabled={busy || !mobilityState} className="text-[12px] px-2 py-1 rounded-none border border-[var(--tp-border)] text-[var(--tp-text-secondary)] hover:border-[var(--tp-accent)] disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="p-4 flex flex-col gap-3 overflow-y-auto no-scrollbar" aria-live="polite">
        {turns.length === 0 && <p className="text-[12px] text-[var(--tp-text-muted)]">No questions yet. Try a suggestion above.</p>}
        {turns.map((t, i) => (
          <div key={i} className="rail-section" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">{t.question}</span>
            <span className="text-[13px] text-[var(--tp-text-primary)] leading-relaxed">{t.answer}</span>
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[var(--ink-2)]">{SOURCE_LABEL[t.source]}</span>
              {canSpeak && (
                <button onClick={() => speak(t.answer)} aria-label="Read answer aloud" className="inline-flex items-center gap-1 text-[12px] text-[var(--tp-text-muted)] hover:text-[var(--tp-accent)]" ><Icon name="volume" size={14} /> Speak</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
