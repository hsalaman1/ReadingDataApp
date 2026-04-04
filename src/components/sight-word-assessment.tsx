'use client';

import { useState } from 'react';
import { FRY_FIRST_100 } from '@/lib/constants';
import { SightWordData, TrialData } from '@/lib/types';
import TrialGrid from './trial-grid';

interface SightWordAssessmentProps {
  data: SightWordData;
  onDataChange: (data: SightWordData) => void;
}

type Phase = 'screening' | 'select' | 'correction';

export default function SightWordAssessment({ data, onDataChange }: SightWordAssessmentProps) {
  const { screening = {}, workingSet = [], errorTrials = {} } = data;

  const errorWords = Object.entries(screening)
    .filter(([, v]) => v === 'incorrect')
    .map(([w]) => w);
  const correctWords = Object.entries(screening)
    .filter(([, v]) => v === 'correct')
    .map(([w]) => w);
  const screenedCount = Object.keys(screening).length;

  // Derive initial phase from data state
  const derivePhase = (): Phase => {
    if (workingSet.length > 0 && Object.keys(errorTrials).length > 0) return 'correction';
    if (workingSet.length > 0) return 'correction';
    return 'screening';
  };

  const [phase, setPhase] = useState<Phase>(derivePhase);

  const update = (partial: Partial<SightWordData>) => {
    onDataChange({ ...data, ...partial });
  };

  const markWord = (word: string, result: 'correct' | 'incorrect') => {
    update({ screening: { ...screening, [word]: result } });
  };

  const clearWord = (word: string) => {
    const s = { ...screening };
    delete s[word];
    update({ screening: s });
  };

  const toggleWS = (word: string) => {
    const ws = workingSet.includes(word)
      ? workingSet.filter((w) => w !== word)
      : [...workingSet, word];
    update({ workingSet: ws });
  };

  const selectAllErrors = () => {
    update({ workingSet: [...errorWords] });
  };

  const resetScreening = () => {
    onDataChange({ screening: {}, workingSet: [], errorTrials: {} });
    setPhase('screening');
  };

  // Phase 1: Screening
  if (phase === 'screening') {
    return (
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Phase 1: Sight Word Screening
            </div>
            <div className="text-xs text-slate-500">
              Tap ✓ or ✗ for each word as the student reads. {screenedCount}/100 screened.
            </div>
          </div>
          {screenedCount > 0 && (
            <div className="text-xs font-bold font-data" style={{ color: '#0369a1' }}>
              {correctWords.length}✓ {errorWords.length}✗
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-slate-200 rounded-full mb-4 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${(screenedCount / 100) * 100}%`,
              background: 'linear-gradient(90deg, #22c55e, #3b82f6)',
            }}
          />
        </div>

        {/* Word grid */}
        <div
          className="mb-4"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: '6px',
          }}
        >
          {FRY_FIRST_100.map((word) => {
            const status = screening[word];
            return (
              <div
                key={word}
                className="rounded-lg p-1.5 flex items-center justify-between gap-1"
                style={{
                  border:
                    status === 'correct'
                      ? '2px solid #22c55e'
                      : status === 'incorrect'
                        ? '2px solid #ef4444'
                        : '1px solid #d1d5db',
                  background:
                    status === 'correct'
                      ? '#f0fdf4'
                      : status === 'incorrect'
                        ? '#fef2f2'
                        : 'white',
                }}
              >
                <span className="font-heading text-sm text-slate-900 flex-1 pl-1">
                  {word}
                </span>
                <div className="flex gap-0.5">
                  <button
                    onClick={() => markWord(word, 'correct')}
                    className="tap-target-md rounded-md border-none font-bold text-base cursor-pointer flex items-center justify-center"
                    style={{
                      width: '30px',
                      height: '30px',
                      background: status === 'correct' ? '#22c55e' : '#e2e8f0',
                      color: status === 'correct' ? 'white' : '#94a3b8',
                    }}
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => markWord(word, 'incorrect')}
                    className="tap-target-md rounded-md border-none font-bold text-base cursor-pointer flex items-center justify-center"
                    style={{
                      width: '30px',
                      height: '30px',
                      background: status === 'incorrect' ? '#ef4444' : '#e2e8f0',
                      color: status === 'incorrect' ? 'white' : '#94a3b8',
                    }}
                  >
                    ✗
                  </button>
                  {status && (
                    <button
                      onClick={() => clearWord(word)}
                      className="rounded border-none bg-transparent text-slate-300 text-sm cursor-pointer flex items-center justify-center"
                      style={{ width: '20px', height: '30px' }}
                    >
                      ↩
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {errorWords.length > 0 && (
          <button
            onClick={() => setPhase('select')}
            className="w-full py-3.5 rounded-xl border-none text-white text-base font-bold cursor-pointer tap-target"
            style={{ background: '#f59e0b', boxShadow: '0 4px 12px rgba(245,158,11,0.3)' }}
          >
            Continue → Select Working Set ({errorWords.length} errors found)
          </button>
        )}
        {screenedCount > 0 && (
          <button
            onClick={resetScreening}
            className="w-full py-2.5 rounded-lg mt-2 text-slate-400 text-xs font-semibold cursor-pointer bg-white"
            style={{ border: '1px solid #e2e8f0' }}
          >
            Reset Screening
          </button>
        )}
      </div>
    );
  }

  // Phase 1.5: Select Working Set
  if (phase === 'select') {
    return (
      <div>
        <div className="mb-3">
          <div className="text-sm font-semibold text-slate-900">
            Select Working Set from Errors
          </div>
          <div className="text-xs text-slate-500">
            Screening: {correctWords.length}✓ correct, {errorWords.length}✗ errors out of{' '}
            {screenedCount} screened. Tap errors to select. ({workingSet.length} selected)
          </div>
        </div>

        <div className="flex gap-2 mb-3 flex-wrap">
          <button
            onClick={selectAllErrors}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid #f59e0b', background: '#fffbeb', color: '#92400e' }}
          >
            Select All ({errorWords.length})
          </button>
          <button
            onClick={() => update({ workingSet: [] })}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-white text-slate-500"
            style={{ border: '1px solid #e2e8f0' }}
          >
            Clear
          </button>
          <button
            onClick={() => setPhase('screening')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-white text-slate-500"
            style={{ border: '1px solid #e2e8f0' }}
          >
            ← Back
          </button>
        </div>

        <div
          className="mb-4"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: '6px',
          }}
        >
          {errorWords.map((word) => {
            const sel = workingSet.includes(word);
            return (
              <button
                key={word}
                onClick={() => toggleWS(word)}
                className="py-2.5 px-3.5 rounded-lg cursor-pointer text-sm font-semibold font-heading text-left transition-all"
                style={{
                  border: sel ? '2px solid #f59e0b' : '1px solid #fecaca',
                  background: sel ? '#fef3c7' : '#fef2f2',
                  color: sel ? '#92400e' : '#991b1b',
                }}
              >
                {word}
              </button>
            );
          })}
        </div>

        {workingSet.length > 0 && (
          <button
            onClick={() => setPhase('correction')}
            className="w-full py-3.5 rounded-xl border-none text-white text-base font-bold cursor-pointer tap-target"
            style={{ background: '#f59e0b', boxShadow: '0 4px 12px rgba(245,158,11,0.3)' }}
          >
            Start Error Correction → ({workingSet.length} words)
          </button>
        )}
      </div>
    );
  }

  // Phase 2: Error Correction
  if (phase === 'correction') {
    const handleTrialsChange = (newTrials: TrialData) => {
      update({ errorTrials: newTrials });
    };

    return (
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Phase 2: Error Correction
            </div>
            <div className="text-xs text-slate-500">
              Screening: {correctWords.length}✓ / {errorWords.length}✗ · Working on{' '}
              {workingSet.length} words
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setPhase('select')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-white text-slate-500"
              style={{ border: '1px solid #e2e8f0' }}
            >
              Edit Set
            </button>
            <button
              onClick={() => setPhase('screening')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-white text-slate-500"
              style={{ border: '1px solid #e2e8f0' }}
            >
              Screening
            </button>
          </div>
        </div>

        <div
          className="rounded-lg px-3.5 py-2.5 mb-3 text-xs"
          style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }}
        >
          Show and read · Discrimination training · Phonics/Phoneme deletion · Rapid naming
          practice
        </div>

        <TrialGrid
          words={workingSet}
          trials={errorTrials}
          onTrialsChange={handleTrialsChange}
        />
      </div>
    );
  }

  return null;
}
