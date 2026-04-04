'use client';

import { useState } from 'react';

interface WordInputProps {
  words: string[];
  onWordsChange: (words: string[]) => void;
  placeholder?: string;
}

export default function WordInput({
  words,
  onWordsChange,
  placeholder = 'Type a word and press Enter',
}: WordInputProps) {
  const [input, setInput] = useState('');

  const add = () => {
    const w = input.trim();
    if (w && !words.includes(w)) {
      onWordsChange([...words, w]);
      setInput('');
    }
  };

  return (
    <div>
      <div className="flex gap-1.5 mb-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <button
          onClick={add}
          className="px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold cursor-pointer text-sm tap-target"
        >
          Add
        </button>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {words.map((w) => (
          <span
            key={w}
            className="bg-slate-200 rounded-md px-2.5 py-1 text-xs flex items-center gap-1.5"
          >
            {w}
            <button
              onClick={() => onWordsChange(words.filter((x) => x !== w))}
              className="bg-transparent border-none cursor-pointer text-slate-400 text-base p-0 leading-none"
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
