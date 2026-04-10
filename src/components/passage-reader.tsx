'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';

interface PassageReaderData {
  total_words: string;
  errors: string;
  time_seconds: number;
  error_words: number[];
}

interface PassageReaderProps {
  label?: string;
  passageText: string;
  data: PassageReaderData;
  onDataChange: (data: PassageReaderData) => void;
}

const pct = (c: number, t: number) =>
  t === 0 ? '—' : `${Math.round((c / t) * 100)}%`;

export default function PassageReader({ label, passageText, data, onDataChange }: PassageReaderProps) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(data.time_seconds || 0);
  const [editingTime, setEditingTime] = useState(false);
  const [timeInput, setTimeInput] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number | null>(null);

  const words = useMemo(() => passageText.split(/\s+/).filter(Boolean), [passageText]);
  const errorSet = useMemo(() => new Set(data.error_words || []), [data.error_words]);

  const tw = words.length;
  const er = errorSet.size;
  const tm = elapsed / 60;
  const wcpm = tm > 0 && tw > 0 ? Math.round((tw - er) / tm) : 0;
  const acc = tw > 0 ? pct(tw - er, tw) : '—';

  const syncData = useCallback((newErrorWords: number[], newTime?: number) => {
    const errCount = newErrorWords.length;
    onDataChange({
      total_words: String(tw),
      errors: String(errCount),
      time_seconds: newTime !== undefined ? newTime : Math.round(elapsed),
      error_words: newErrorWords,
    });
  }, [tw, elapsed, onDataChange]);

  const startTimer = useCallback(() => {
    startRef.current = Date.now() - elapsed * 1000;
    setRunning(true);
    intervalRef.current = setInterval(() => {
      setElapsed((Date.now() - startRef.current!) / 1000);
    }, 100);
  }, [elapsed]);

  const stopTimer = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    const rounded = Math.round(elapsed);
    setElapsed(rounded);
    syncData(data.error_words || [], rounded);
  }, [elapsed, data.error_words, syncData]);

  const resetTimer = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    setElapsed(0);
    syncData(data.error_words || [], 0);
  }, [data.error_words, syncData]);

  const resetErrors = useCallback(() => {
    syncData([], Math.round(elapsed));
  }, [elapsed, syncData]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const toggleWord = (index: number) => {
    const current = data.error_words || [];
    const next = current.includes(index)
      ? current.filter((i) => i !== index)
      : [...current, index];
    syncData(next);
  };

  const openTimeEditor = () => {
    const mins = Math.floor(elapsed / 60);
    const secs = Math.floor(elapsed % 60);
    setTimeInput(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    setEditingTime(true);
  };

  const applyTimeEdit = () => {
    const parts = timeInput.split(':');
    let totalSeconds = 0;
    if (parts.length === 2) {
      totalSeconds = (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
    } else {
      totalSeconds = parseInt(timeInput) || 0;
    }
    setElapsed(totalSeconds);
    setEditingTime(false);
    syncData(data.error_words || [], totalSeconds);
  };

  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60);

  return (
    <div className="rounded-xl p-4 mb-3" style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}>
      {label && (
        <div className="font-semibold text-sm mb-2.5" style={{ color: '#0369a1' }}>
          {label}
        </div>
      )}

      {/* Timer controls */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        {editingTime ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              placeholder="MM:SS"
              className="w-20 px-2 py-1.5 rounded-md text-center font-data font-bold text-lg"
              style={{ border: '1px solid #0369a1' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyTimeEdit();
                if (e.key === 'Escape') setEditingTime(false);
              }}
              autoFocus
            />
            <button
              onClick={applyTimeEdit}
              className="px-3 py-1.5 rounded-lg border-none text-white font-semibold text-xs cursor-pointer"
              style={{ background: '#0369a1' }}
            >
              Set
            </button>
            <button
              onClick={() => setEditingTime(false)}
              className="px-3 py-1.5 rounded-lg bg-white text-slate-500 font-semibold text-xs cursor-pointer"
              style={{ border: '1px solid #cbd5e1' }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={openTimeEditor}
            className="font-data font-bold bg-transparent border-none cursor-pointer p-0"
            style={{
              fontSize: '32px',
              color: running ? '#0369a1' : '#334155',
              minWidth: '100px',
            }}
            title="Tap to edit time"
            disabled={running}
          >
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </button>
        )}
        <button
          onClick={running ? stopTimer : startTimer}
          className="tap-target px-5 py-2 rounded-lg border-none text-white font-bold text-sm cursor-pointer"
          style={{ background: running ? '#ef4444' : '#22c55e' }}
        >
          {running ? '■ Stop' : '▶ Start'}
        </button>
        <button
          onClick={resetTimer}
          className="px-4 py-2 rounded-lg bg-white text-slate-500 font-semibold text-sm cursor-pointer"
          style={{ border: '1px solid #cbd5e1' }}
        >
          Reset
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-4 mb-3 flex-wrap">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-slate-500 font-semibold">Words</span>
          <div className="font-data font-bold text-xl" style={{ color: '#334155' }}>{tw}</div>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-slate-500 font-semibold">Errors</span>
          <div className="font-data font-bold text-xl" style={{ color: er > 0 ? '#dc2626' : '#334155' }}>{er}</div>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-slate-500 font-semibold">WCPM</span>
          <div className="font-data font-bold text-xl" style={{ color: '#0369a1' }}>{wcpm}</div>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-slate-500 font-semibold">Accuracy</span>
          <div className="font-data font-bold text-xl" style={{ color: '#0369a1' }}>{acc}</div>
        </div>
        {er > 0 && (
          <button
            onClick={resetErrors}
            className="self-end px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
          >
            Clear Errors
          </button>
        )}
      </div>

      {/* Interactive passage words */}
      <div
        className="rounded-lg p-3"
        style={{ background: '#ffffff', border: '1px solid #e2e8f0' }}
      >
        <div className="flex flex-wrap gap-1.5 leading-relaxed">
          {words.map((word, idx) => {
            const isError = errorSet.has(idx);
            return (
              <button
                key={idx}
                onClick={() => toggleWord(idx)}
                className="rounded-md cursor-pointer border-none transition-colors"
                style={{
                  padding: '4px 6px',
                  fontSize: '17px',
                  fontFamily: 'inherit',
                  lineHeight: 1.4,
                  background: isError ? '#fef2f2' : 'transparent',
                  color: isError ? '#dc2626' : '#1e293b',
                  border: isError ? '2px solid #fca5a5' : '2px solid transparent',
                  fontWeight: isError ? 600 : 400,
                  textDecoration: isError ? 'underline' : 'none',
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'manipulation',
                }}
              >
                {word}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
