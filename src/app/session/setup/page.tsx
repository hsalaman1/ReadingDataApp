'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { STUDENTS, READING_LEVEL_SHORT } from '@/lib/constants';
import { Student, SessionSection } from '@/lib/types';
import { saveSession, saveSections, getLastSessionConfig } from '@/lib/storage';
import Section from '@/components/section';
import WordInput from '@/components/word-input';

interface SetupConfig {
  phonics1_level: string;
  phonics1_lesson: string;
  phonics1_skill: string;
  phonics1_words: string[];
  phonics2_level: string;
  phonics2_lesson: string;
  phonics2_skill: string;
  phonics2_words: string[];
  passage_title: string;
  passage_skill: string;
  passage_level: string;
  ran_words: string[];
  ran_phrases: string[];
  comprehension_q1: string;
  comprehension_q2: string;
  comprehension_q3: string;
  show_lesson2: boolean;
}

const defaultConfig: SetupConfig = {
  phonics1_level: '',
  phonics1_lesson: '',
  phonics1_skill: '',
  phonics1_words: [],
  phonics2_level: '',
  phonics2_lesson: '',
  phonics2_skill: '',
  phonics2_words: [],
  passage_title: '',
  passage_skill: '',
  passage_level: '',
  ran_words: [],
  ran_phrases: [],
  comprehension_q1: '',
  comprehension_q2: '',
  comprehension_q3: '',
  show_lesson2: false,
};

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentId = searchParams.get('student');

  const [student, setStudent] = useState<Student | null>(null);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [config, setConfig] = useState<SetupConfig>(defaultConfig);

  useEffect(() => {
    const found = STUDENTS.find((s) => s.id === studentId);
    if (found) {
      setStudent(found);
      // Try to pre-populate from last session
      const lastSections = getLastSessionConfig(found.id);
      if (lastSections) {
        const newConfig = { ...defaultConfig };
        for (const section of lastSections) {
          const c = section.config as Record<string, unknown>;
          if (section.section_type === 'phonics_instruction' && section.section_order <= 1) {
            if (section.section_order === 0) {
              newConfig.phonics1_level = (c.level as string) || '';
              newConfig.phonics1_lesson = (c.lesson as string) || '';
              newConfig.phonics1_skill = (c.skill as string) || '';
              newConfig.phonics1_words = (c.words as string[]) || [];
            } else {
              newConfig.phonics2_level = (c.level as string) || '';
              newConfig.phonics2_lesson = (c.lesson as string) || '';
              newConfig.phonics2_skill = (c.skill as string) || '';
              newConfig.phonics2_words = (c.words as string[]) || [];
              newConfig.show_lesson2 = true;
            }
          }
          if (section.section_type === 'passage_running_record') {
            newConfig.passage_title = (c.passage_title as string) || '';
            newConfig.passage_skill = (c.skill as string) || '';
            newConfig.passage_level = (c.level as string) || '';
          }
          if (section.section_type === 'fluency_ran_words') {
            newConfig.ran_words = (c.words as string[]) || [];
          }
          if (section.section_type === 'fluency_ran_phrases') {
            newConfig.ran_phrases = (c.phrases as string[]) || [];
          }
          if (section.section_type === 'comprehension') {
            const q = c.questions as Record<string, string> | undefined;
            if (q) {
              newConfig.comprehension_q1 = q.concrete || '';
              newConfig.comprehension_q2 = q.inference || '';
              newConfig.comprehension_q3 = q.evaluate || '';
            }
          }
        }
        setConfig(newConfig);
      }
    }
  }, [studentId]);

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Student not found</p>
      </div>
    );
  }

  const isEE = student.reading_level === 'emergent_early';
  const isTF = student.reading_level === 'transitional_fluent';

  const startSession = () => {
    const sessionId = uuidv4();
    const sections: SessionSection[] = [];
    let order = 0;

    // For E/E: sight words section
    if (isEE) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'sight_word_screening',
        section_order: order++,
        config: { word_list: 'fry_first_100', total_words: 100 },
        data: {},
      });
    }

    // Phonics Lesson 1
    if (config.phonics1_words.length > 0) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'phonics_instruction',
        section_order: order++,
        config: {
          level: config.phonics1_level,
          lesson: config.phonics1_lesson,
          skill: config.phonics1_skill,
          words: config.phonics1_words,
          lesson_number: 1,
        },
        data: { trials: {} },
      });
    }

    // Phonics Lesson 2
    if (config.show_lesson2 && config.phonics2_words.length > 0) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'phonics_instruction',
        section_order: order++,
        config: {
          level: config.phonics2_level,
          lesson: config.phonics2_lesson,
          skill: config.phonics2_skill,
          words: config.phonics2_words,
          lesson_number: 2,
        },
        data: { trials: {} },
      });
    }

    // RAN Words
    if (config.ran_words.length > 0) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'fluency_ran_words',
        section_order: order++,
        config: { words: config.ran_words },
        data: { trials: {} },
      });
    }

    // RAN Phrases
    if (config.ran_phrases.length > 0) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'fluency_ran_phrases',
        section_order: order++,
        config: { phrases: config.ran_phrases },
        data: { trials: [] },
      });
    }

    // Passage Running Record
    sections.push({
      id: uuidv4(),
      session_id: sessionId,
      section_type: 'passage_running_record',
      section_order: order++,
      config: {
        passage_title: config.passage_title,
        skill: config.passage_skill,
        level: config.passage_level,
      },
      data: {
        reads: [
          { label: '1st Read', total_words: '', errors: '', time_seconds: 0 },
          { label: '2nd Read', total_words: '', errors: '', time_seconds: 0 },
        ],
      },
    });

    // Comprehension (T/F only)
    if (isTF) {
      sections.push({
        id: uuidv4(),
        session_id: sessionId,
        section_type: 'comprehension',
        section_order: order++,
        config: {
          questions: {
            concrete: config.comprehension_q1,
            inference: config.comprehension_q2,
            evaluate: config.comprehension_q3,
          },
        },
        data: { responses: { concrete: '', inference: '', evaluate: '' } },
      });
    }

    // Vocabulary & Notes
    sections.push({
      id: uuidv4(),
      session_id: sessionId,
      section_type: 'vocabulary',
      section_order: order++,
      config: {},
      data: { notes: '' },
    });

    // Save session
    saveSession({
      id: sessionId,
      student_id: student.id,
      session_date: sessionDate,
      status: 'in_progress',
      session_notes: '',
      phonology_notes: '',
    });
    saveSections(sections);

    router.push(`/session/${sessionId}/collect`);
  };

  const inputClass = 'w-full px-3.5 py-2.5 rounded-lg text-sm';
  const inputStyle = { border: '1px solid #cbd5e1' };

  return (
    <div className="min-h-screen bg-slate-50">
      <div style={{ maxWidth: '600px' }} className="mx-auto px-5 py-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/')}
            className="bg-transparent border-none cursor-pointer text-sm font-semibold"
            style={{ color: '#3b82f6' }}
          >
            ← Back
          </button>
          <div className="text-right">
            <div className="font-heading text-lg text-slate-900">{student.name}</div>
            <div className="text-xs text-slate-500">
              {isEE ? 'Emergent & Early' : 'Transitional & Fluent'}
            </div>
          </div>
        </div>

        <h2 className="font-heading text-xl text-slate-900 mb-5">Session Setup</h2>

        {/* Date */}
        <Section title="Session Date" color="#6366f1">
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className={inputClass}
            style={inputStyle}
          />
        </Section>

        {/* Phonics Lesson 1 */}
        <Section title="Phonics Instruction — Lesson 1" color="#8b5cf6">
          <div className="grid gap-2.5">
            <input
              placeholder="Level (e.g., I54)"
              value={config.phonics1_level}
              onChange={(e) => setConfig((p) => ({ ...p, phonics1_level: e.target.value }))}
              className={inputClass}
              style={inputStyle}
            />
            <input
              placeholder="Lesson (e.g., P/133)"
              value={config.phonics1_lesson}
              onChange={(e) => setConfig((p) => ({ ...p, phonics1_lesson: e.target.value }))}
              className={inputClass}
              style={inputStyle}
            />
            <input
              placeholder="Skill (e.g., ed, ing, st, sp)"
              value={config.phonics1_skill}
              onChange={(e) => setConfig((p) => ({ ...p, phonics1_skill: e.target.value }))}
              className={inputClass}
              style={inputStyle}
            />
            <div className="text-xs font-semibold text-slate-500">Words:</div>
            <WordInput
              words={config.phonics1_words}
              onWordsChange={(w) => setConfig((p) => ({ ...p, phonics1_words: w }))}
            />
          </div>
        </Section>

        {/* Phonics Lesson 2 toggle */}
        {!config.show_lesson2 ? (
          <button
            onClick={() => setConfig((p) => ({ ...p, show_lesson2: true }))}
            className="w-full py-2.5 rounded-lg mb-4 text-purple-500 text-sm font-semibold cursor-pointer bg-white"
            style={{ border: '1px dashed #a78bfa' }}
          >
            + Add Phonics Lesson 2
          </button>
        ) : (
          <Section title="Phonics Instruction — Lesson 2 (Optional)" color="#a78bfa">
            <div className="grid gap-2.5">
              <input
                placeholder="Level"
                value={config.phonics2_level}
                onChange={(e) => setConfig((p) => ({ ...p, phonics2_level: e.target.value }))}
                className={inputClass}
                style={inputStyle}
              />
              <input
                placeholder="Lesson"
                value={config.phonics2_lesson}
                onChange={(e) => setConfig((p) => ({ ...p, phonics2_lesson: e.target.value }))}
                className={inputClass}
                style={inputStyle}
              />
              <input
                placeholder="Skill"
                value={config.phonics2_skill}
                onChange={(e) => setConfig((p) => ({ ...p, phonics2_skill: e.target.value }))}
                className={inputClass}
                style={inputStyle}
              />
              <WordInput
                words={config.phonics2_words}
                onWordsChange={(w) => setConfig((p) => ({ ...p, phonics2_words: w }))}
              />
            </div>
          </Section>
        )}

        {/* Fluency Passage */}
        <Section title="Fluency Passage" color="#0ea5e9">
          <div className="grid gap-2.5">
            <input
              placeholder="Passage title"
              value={config.passage_title}
              onChange={(e) => setConfig((p) => ({ ...p, passage_title: e.target.value }))}
              className={inputClass}
              style={inputStyle}
            />
            <div className="flex gap-2.5">
              <input
                placeholder="Skill (e.g., aw)"
                value={config.passage_skill}
                onChange={(e) => setConfig((p) => ({ ...p, passage_skill: e.target.value }))}
                className="flex-1 px-3.5 py-2.5 rounded-lg text-sm"
                style={inputStyle}
              />
              <input
                placeholder="Level"
                value={config.passage_level}
                onChange={(e) => setConfig((p) => ({ ...p, passage_level: e.target.value }))}
                className="px-3.5 py-2.5 rounded-lg text-sm"
                style={{ ...inputStyle, width: '80px' }}
              />
            </div>
            <div className="text-xs font-semibold text-slate-500">RAN Words:</div>
            <WordInput
              words={config.ran_words}
              onWordsChange={(w) => setConfig((p) => ({ ...p, ran_words: w }))}
              placeholder="Add RAN words"
            />
            <div className="text-xs font-semibold text-slate-500 mt-1.5">RAN Phrases:</div>
            <WordInput
              words={config.ran_phrases}
              onWordsChange={(w) => setConfig((p) => ({ ...p, ran_phrases: w }))}
              placeholder="Add a phrase"
            />
          </div>
        </Section>

        {/* Comprehension (T/F only) */}
        {isTF && (
          <Section title="Comprehension Questions" color="#10b981">
            <div className="grid gap-2.5">
              <input
                placeholder="Concrete question"
                value={config.comprehension_q1}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, comprehension_q1: e.target.value }))
                }
                className={inputClass}
                style={inputStyle}
              />
              <input
                placeholder="Inference question"
                value={config.comprehension_q2}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, comprehension_q2: e.target.value }))
                }
                className={inputClass}
                style={inputStyle}
              />
              <input
                placeholder="Evaluate/Conclusion question"
                value={config.comprehension_q3}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, comprehension_q3: e.target.value }))
                }
                className={inputClass}
                style={inputStyle}
              />
            </div>
          </Section>
        )}

        {/* E/E sight word note */}
        {isEE && (
          <div
            className="rounded-xl px-4 py-3 mb-4 text-xs"
            style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }}
          >
            <strong>Sight Words:</strong> All 100 Fry words will be available during the
            session. Screen them first, then errors auto-populate your working set for error
            correction.
          </div>
        )}

        <button
          onClick={startSession}
          className="w-full py-4 rounded-xl border-none text-white text-lg font-bold cursor-pointer mt-1 tap-target"
          style={{ background: '#3b82f6', boxShadow: '0 4px 12px rgba(59,130,246,0.3)' }}
        >
          Start Data Collection →
        </button>
      </div>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-slate-500">Loading...</p>
        </div>
      }
    >
      <SetupContent />
    </Suspense>
  );
}
