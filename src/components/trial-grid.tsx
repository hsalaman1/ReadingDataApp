'use client';

import { TrialResult, TrialData } from '@/lib/types';

interface TrialGridProps {
  words: string[];
  trials: TrialData;
  onTrialsChange: (trials: TrialData) => void;
}

const pct = (c: number, t: number) =>
  t === 0 ? '—' : `${Math.round((c / t) * 100)}%`;

export default function TrialGrid({ words, trials, onTrialsChange }: TrialGridProps) {
  const toggle = (word: string, idx: number) => {
    const copy = { ...trials };
    if (!copy[word]) copy[word] = [];
    const arr = [...copy[word]];
    arr[idx] = arr[idx] === 'correct' ? 'incorrect' : 'correct';
    copy[word] = arr;
    onTrialsChange(copy);
  };

  const addTrial = (word: string) => {
    const copy = { ...trials };
    if (!copy[word]) copy[word] = [];
    copy[word] = [...copy[word], 'correct' as TrialResult];
    onTrialsChange(copy);
  };

  const removeLast = (word: string) => {
    const copy = { ...trials };
    if (copy[word]?.length > 0) {
      copy[word] = copy[word].slice(0, -1);
    }
    onTrialsChange(copy);
  };

  const totalCorrect = Object.values(trials).reduce(
    (s, a) => s + a.filter((t) => t === 'correct').length,
    0
  );
  const totalTrials = Object.values(trials).reduce((s, a) => s + a.length, 0);

  return (
    <div>
      <div
        className="mb-2.5"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: '6px',
        }}
      >
        {words.map((word) => {
          const wt = trials[word] || [];
          return (
            <div
              key={word}
              className="border border-slate-300 rounded-lg p-2 bg-slate-50"
              style={{ minHeight: '70px' }}
            >
              <div className="font-heading text-sm mb-1.5 text-slate-800">
                {word}
              </div>
              <div className="flex gap-1 flex-wrap items-center">
                {wt.map((t, i) => (
                  <button
                    key={i}
                    onClick={() => toggle(word, i)}
                    className="tap-target-sm rounded-md border-none cursor-pointer text-base flex items-center justify-center font-bold text-white"
                    style={{
                      width: '28px',
                      height: '28px',
                      background: t === 'correct' ? '#22c55e' : '#ef4444',
                    }}
                  >
                    {t === 'correct' ? '✓' : '✗'}
                  </button>
                ))}
                <button
                  onClick={() => addTrial(word)}
                  className="tap-target-sm rounded-md bg-transparent cursor-pointer text-lg text-slate-400 flex items-center justify-center"
                  style={{
                    width: '28px',
                    height: '28px',
                    border: '2px dashed #cbd5e1',
                  }}
                >
                  +
                </button>
                {wt.length > 0 && (
                  <button
                    onClick={() => removeLast(word)}
                    className="rounded border-none bg-slate-100 cursor-pointer text-xs text-slate-400 flex items-center justify-center"
                    style={{ width: '20px', height: '20px' }}
                  >
                    ↩
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {totalTrials > 0 && (
        <div className="text-xs text-slate-500 text-right italic font-data">
          {totalCorrect}/{totalTrials} correct ({pct(totalCorrect, totalTrials)})
        </div>
      )}
    </div>
  );
}
