'use client';

import { TrialResult } from '@/lib/types';

interface PhraseTrialData {
  phrase: string;
  attempts: TrialResult[];
}

interface PhraseGridProps {
  phrases: string[];
  trials: PhraseTrialData[];
  onTrialsChange: (trials: PhraseTrialData[]) => void;
}

export default function PhraseGrid({ phrases, trials, onTrialsChange }: PhraseGridProps) {
  const toggle = (idx: number, tIdx: number) => {
    const copy = [...trials];
    if (!copy[idx]) copy[idx] = { phrase: phrases[idx], attempts: [] };
    const a = [...copy[idx].attempts];
    a[tIdx] = a[tIdx] === 'correct' ? 'incorrect' : 'correct';
    copy[idx] = { ...copy[idx], attempts: a };
    onTrialsChange(copy);
  };

  const addTrial = (idx: number) => {
    const copy = [...trials];
    if (!copy[idx]) copy[idx] = { phrase: phrases[idx], attempts: [] };
    copy[idx] = { ...copy[idx], attempts: [...copy[idx].attempts, 'correct' as TrialResult] };
    onTrialsChange(copy);
  };

  return (
    <div className="grid gap-1.5">
      {phrases.map((phrase, idx) => {
        const t = trials[idx]?.attempts || [];
        return (
          <div
            key={idx}
            className="flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200"
          >
            <span className="flex-1 text-sm font-medium text-slate-700">{phrase}</span>
            <div className="flex gap-1 items-center">
              {t.map((v, tIdx) => (
                <button
                  key={tIdx}
                  onClick={() => toggle(idx, tIdx)}
                  className="tap-target-sm rounded-md border-none cursor-pointer text-sm font-bold text-white flex items-center justify-center"
                  style={{
                    width: '26px',
                    height: '26px',
                    background: v === 'correct' ? '#22c55e' : '#ef4444',
                  }}
                >
                  {v === 'correct' ? '✓' : '✗'}
                </button>
              ))}
              <button
                onClick={() => addTrial(idx)}
                className="rounded-md bg-transparent cursor-pointer text-base text-slate-400 flex items-center justify-center"
                style={{
                  width: '26px',
                  height: '26px',
                  border: '2px dashed #cbd5e1',
                }}
              >
                +
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
