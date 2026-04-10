'use client';

import { LessonPlanConfig } from '@/lib/types';
import Section from '@/components/section';
import WordInput from '@/components/word-input';

interface SessionConfigFormProps {
  config: LessonPlanConfig;
  onConfigChange: (config: LessonPlanConfig) => void;
  readOnly?: boolean;
}

export default function SessionConfigForm({
  config,
  onConfigChange,
  readOnly = false,
}: SessionConfigFormProps) {
  const inputClass = 'w-full px-3.5 py-2.5 rounded-lg text-sm';
  const inputStyle = { border: '1px solid #cbd5e1' };

  const update = (partial: Partial<LessonPlanConfig>) => {
    onConfigChange({ ...config, ...partial });
  };

  return (
    <>
      {/* Phonics Lesson 1 */}
      <Section title="Phonics Instruction — Lesson 1" color="#8b5cf6">
        <div className="grid gap-2.5">
          <input
            placeholder="Level (e.g., I54)"
            value={config.phonics1_level}
            onChange={(e) => update({ phonics1_level: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <input
            placeholder="Lesson (e.g., P/133)"
            value={config.phonics1_lesson}
            onChange={(e) => update({ phonics1_lesson: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <input
            placeholder="Skill (e.g., ed, ing, st, sp)"
            value={config.phonics1_skill}
            onChange={(e) => update({ phonics1_skill: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <div className="text-xs font-semibold text-slate-500">Words:</div>
          {readOnly ? (
            <div className="flex flex-wrap gap-1.5">
              {config.phonics1_words.map((w) => (
                <span
                  key={w}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                >
                  {w}
                </span>
              ))}
            </div>
          ) : (
            <WordInput
              words={config.phonics1_words}
              onWordsChange={(w) => update({ phonics1_words: w })}
            />
          )}
        </div>
      </Section>

      {/* Phonics Lesson 2 toggle */}
      {!config.show_lesson2 && !readOnly ? (
        <button
          onClick={() => update({ show_lesson2: true })}
          className="w-full py-2.5 rounded-lg mb-4 text-purple-500 text-sm font-semibold cursor-pointer bg-white"
          style={{ border: '1px dashed #a78bfa' }}
        >
          + Add Phonics Lesson 2
        </button>
      ) : config.show_lesson2 ? (
        <Section title="Phonics Instruction — Lesson 2 (Optional)" color="#a78bfa">
          <div className="grid gap-2.5">
            <input
              placeholder="Level"
              value={config.phonics2_level}
              onChange={(e) => update({ phonics2_level: e.target.value })}
              className={inputClass}
              style={inputStyle}
              readOnly={readOnly}
            />
            <input
              placeholder="Lesson"
              value={config.phonics2_lesson}
              onChange={(e) => update({ phonics2_lesson: e.target.value })}
              className={inputClass}
              style={inputStyle}
              readOnly={readOnly}
            />
            <input
              placeholder="Skill"
              value={config.phonics2_skill}
              onChange={(e) => update({ phonics2_skill: e.target.value })}
              className={inputClass}
              style={inputStyle}
              readOnly={readOnly}
            />
            {readOnly ? (
              <div className="flex flex-wrap gap-1.5">
                {config.phonics2_words.map((w) => (
                  <span
                    key={w}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                  >
                    {w}
                  </span>
                ))}
              </div>
            ) : (
              <WordInput
                words={config.phonics2_words}
                onWordsChange={(w) => update({ phonics2_words: w })}
              />
            )}
          </div>
        </Section>
      ) : null}

      {/* Fluency Passage */}
      <Section title="Fluency Passage" color="#0ea5e9">
        <div className="grid gap-2.5">
          <input
            placeholder="Passage title"
            value={config.passage_title}
            onChange={(e) => update({ passage_title: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <div className="flex gap-2.5">
            <input
              placeholder="Skill (e.g., aw)"
              value={config.passage_skill}
              onChange={(e) => update({ passage_skill: e.target.value })}
              className="flex-1 px-3.5 py-2.5 rounded-lg text-sm"
              style={inputStyle}
              readOnly={readOnly}
            />
            <input
              placeholder="Level"
              value={config.passage_level}
              onChange={(e) => update({ passage_level: e.target.value })}
              className="px-3.5 py-2.5 rounded-lg text-sm"
              style={{ ...inputStyle, width: '80px' }}
              readOnly={readOnly}
            />
          </div>
          {readOnly ? (
            config.passage_text ? (
              <div
                className="rounded-lg px-3.5 py-2.5 text-sm text-slate-700 whitespace-pre-wrap"
                style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}
              >
                {config.passage_text}
              </div>
            ) : null
          ) : (
            <textarea
              placeholder="Paste or type the reading passage here..."
              value={config.passage_text || ''}
              onChange={(e) => update({ passage_text: e.target.value })}
              className="w-full min-h-28 px-3.5 py-2.5 rounded-lg text-sm resize-y"
              style={{ border: '1px solid #cbd5e1', fontFamily: 'inherit', boxSizing: 'border-box' }}
            />
          )}
          {config.passage_text && (
            <div className="text-xs text-slate-400">
              {config.passage_text.split(/\s+/).filter(Boolean).length} words in passage
            </div>
          )}
          <div className="text-xs font-semibold text-slate-500">RAN Words:</div>
          {readOnly ? (
            <div className="flex flex-wrap gap-1.5">
              {config.ran_words.map((w) => (
                <span
                  key={w}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                >
                  {w}
                </span>
              ))}
            </div>
          ) : (
            <WordInput
              words={config.ran_words}
              onWordsChange={(w) => update({ ran_words: w })}
              placeholder="Add RAN words"
            />
          )}
          <div className="text-xs font-semibold text-slate-500 mt-1.5">RAN Phrases:</div>
          {readOnly ? (
            <div className="flex flex-wrap gap-1.5">
              {config.ran_phrases.map((w) => (
                <span
                  key={w}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                >
                  {w}
                </span>
              ))}
            </div>
          ) : (
            <WordInput
              words={config.ran_phrases}
              onWordsChange={(w) => update({ ran_phrases: w })}
              placeholder="Add a phrase"
            />
          )}
        </div>
      </Section>

      {/* Comprehension Questions */}
      <Section title="Comprehension Questions" color="#10b981">
        <div className="grid gap-2.5">
          <input
            placeholder="Concrete question"
            value={config.comprehension_q1}
            onChange={(e) => update({ comprehension_q1: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <input
            placeholder="Inference question"
            value={config.comprehension_q2}
            onChange={(e) => update({ comprehension_q2: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
          <input
            placeholder="Evaluate/Conclusion question"
            value={config.comprehension_q3}
            onChange={(e) => update({ comprehension_q3: e.target.value })}
            className={inputClass}
            style={inputStyle}
            readOnly={readOnly}
          />
        </div>
      </Section>

      {/* Sight word note */}
      <div
        className="rounded-xl px-4 py-3 mb-4 text-xs"
        style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }}
      >
        <strong>Sight Words:</strong> All 100 Fry words will be available during the
        session. Screen them first, then errors auto-populate your working set for error
        correction.
      </div>
    </>
  );
}
