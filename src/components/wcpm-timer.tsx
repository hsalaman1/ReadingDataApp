'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface TimerData {
  total_words: string;
  errors: string;
  time_seconds: number;
}

interface WCPMTimerProps {
  label?: string;
  data: TimerData;
  onDataChange: (data: TimerData) => void;
}

const pct = (c: number, t: number) =>
  t === 0 ? '—' : `${Math.round((c / t) * 100)}%`;

export default function WCPMTimer({ label, data, onDataChange }: WCPMTimerProps) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(data.time_seconds || 0);
  const [editingTime, setEditingTime] = useState(false);
  const [timeInput, setTimeInput] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number | null>(null);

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
    onDataChange({ ...data, time_seconds: rounded });
  }, [elapsed, data, onDataChange]);

  const resetTimer = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    setElapsed(0);
    onDataChange({ ...data, time_seconds: 0 });
  }, [data, onDataChange]);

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
    onDataChange({ ...data, time_seconds: totalSeconds });
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60);
  const tw = parseInt(data.total_words) || 0;
  const er = parseInt(data.errors) || 0;
  const tm = elapsed / 60;
  const wcpm = tm > 0 && tw > 0 ? Math.round((tw - er) / tm) : 0;
  const acc = tw > 0 ? pct(tw - er, tw) : '—';

  return (
    <div className="rounded-xl p-4 mb-3" style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}>
      {label && (
        <div className="font-semibold text-sm mb-2.5" style={{ color: '#0369a1' }}>
          {label}
        </div>
      )}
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
      <div className="flex gap-3 flex-wrap">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 font-semibold">Total Words</span>
          <input
            type="number"
            value={data.total_words || ''}
            onChange={(e) => onDataChange({ ...data, total_words: e.target.value })}
            className="w-20 px-2.5 py-1.5 rounded-md text-sm"
            style={{ border: '1px solid #cbd5e1' }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 font-semibold">Errors</span>
          <input
            type="number"
            value={data.errors || ''}
            onChange={(e) => onDataChange({ ...data, errors: e.target.value })}
            className="w-20 px-2.5 py-1.5 rounded-md text-sm"
            style={{ border: '1px solid #cbd5e1' }}
          />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 font-semibold">WCPM</span>
          <div className="font-data font-bold text-xl" style={{ color: '#0369a1' }}>
            {wcpm}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 font-semibold">Accuracy</span>
          <div className="font-data font-bold text-xl" style={{ color: '#0369a1' }}>
            {acc}
          </div>
        </div>
      </div>
    </div>
  );
}
