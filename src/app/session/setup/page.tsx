'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { STUDENTS } from '@/lib/constants';
import { Student, SessionSection, LessonPlanConfig, LessonPlan } from '@/lib/types';
import {
  saveSession,
  saveSections,
  getLastSessionConfig,
  getUpcomingPlansForStudent,
  updateLessonPlan,
} from '@/lib/storage';
import SessionConfigForm from '@/components/session-config-form';
import Section from '@/components/section';

const defaultConfig: LessonPlanConfig = {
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
  passage_text: '',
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
  const [config, setConfig] = useState<LessonPlanConfig>(defaultConfig);
  const [availablePlans, setAvailablePlans] = useState<LessonPlan[]>([]);
  const [loadedPlanId, setLoadedPlanId] = useState<string | null>(null);

  const populateFromSections = (sections: SessionSection[]) => {
    const newConfig = { ...defaultConfig };
    let phonicsIndex = 0;
    for (const section of sections) {
      const c = section.config as Record<string, unknown>;
      if (section.section_type === 'phonics_instruction') {
        if (phonicsIndex === 0) {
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
        phonicsIndex++;
      }
      if (section.section_type === 'passage_running_record') {
        newConfig.passage_title = (c.passage_title as string) || '';
        newConfig.passage_skill = (c.skill as string) || '';
        newConfig.passage_level = (c.level as string) || '';
        newConfig.passage_text = (c.passage_text as string) || '';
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
    return newConfig;
  };

  useEffect(() => {
    const found = STUDENTS.find((s) => s.id === studentId);
    if (found) {
      setStudent(found);
      const plans = getUpcomingPlansForStudent(found.id);
      setAvailablePlans(plans);
      const lastSections = getLastSessionConfig(found.id);
      if (lastSections) {
        setConfig(populateFromSections(lastSections));
      }
    }
  }, [studentId]);

  const loadPlan = (plan: LessonPlan) => {
    setConfig({ ...defaultConfig, ...plan.config });
    setSessionDate(plan.planned_date);
    setLoadedPlanId(plan.id);
  };

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Student not found</p>
      </div>
    );
  }

  const hasPassageText = Boolean(config.passage_text?.trim());

  const startSession = () => {
    const sessionId = uuidv4();
    const sections: SessionSection[] = [];
    let order = 0;

    // Sight words section (for all students)
    sections.push({
      id: uuidv4(),
      session_id: sessionId,
      section_type: 'sight_word_screening',
      section_order: order++,
      config: { word_list: 'fry_first_100', total_words: 100 },
      data: {},
    });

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
    const passageWords = hasPassageText
      ? config.passage_text.split(/\s+/).filter(Boolean).length
      : 0;

    const readTemplate = hasPassageText
      ? { total_words: String(passageWords), errors: '0', time_seconds: 0, error_words: [] as number[] }
      : { total_words: '', errors: '', time_seconds: 0 };

    sections.push({
      id: uuidv4(),
      session_id: sessionId,
      section_type: 'passage_running_record',
      section_order: order++,
      config: {
        passage_title: config.passage_title,
        skill: config.passage_skill,
        level: config.passage_level,
        passage_text: config.passage_text,
      },
      data: {
        reads: [
          { label: '1st Read', ...readTemplate },
          { label: '2nd Read', ...readTemplate },
        ],
      },
    });

    // Comprehension (for all students)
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

    // Mark lesson plan as used if one was loaded
    if (loadedPlanId) {
      updateLessonPlan(loadedPlanId, { status: 'used', used_session_id: sessionId });
    }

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
          </div>
        </div>

        <h2 className="font-heading text-xl text-slate-900 mb-5">Session Setup</h2>

        {/* Lesson Plan Banner */}
        {availablePlans.length > 0 && (
          <div
            className="rounded-xl px-4 py-3.5 mb-5"
            style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}
          >
            <div className="font-semibold text-sm mb-2" style={{ color: '#1e40af' }}>
              Lesson Plans Available
            </div>
            <div className="grid gap-2">
              {availablePlans.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => loadPlan(plan)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm cursor-pointer ${
                    loadedPlanId === plan.id
                      ? 'text-white font-semibold'
                      : 'bg-white text-slate-700'
                  }`}
                  style={{
                    border: loadedPlanId === plan.id ? 'none' : '1px solid #dbeafe',
                    background: loadedPlanId === plan.id ? '#3b82f6' : undefined,
                  }}
                >
                  <span>{plan.planned_date}</span>
                  {plan.label && (
                    <span className="ml-2 opacity-75">— {plan.label}</span>
                  )}
                  {loadedPlanId === plan.id && (
                    <span className="ml-2">✓ Loaded</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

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

        <SessionConfigForm
          config={config}
          onConfigChange={setConfig}
        />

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
