'use client';

import { useState, useEffect, useRef, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import { STUDENTS } from '@/lib/constants';
import { Session, SessionSection, Student, SightWordData, TrialData } from '@/lib/types';
import { getSession, getSectionsForSession, saveSection, updateSession } from '@/lib/storage';
import Section from '@/components/section';
import TrialGrid from '@/components/trial-grid';
import PhraseGrid from '@/components/phrase-grid';
import WCPMTimer from '@/components/wcpm-timer';
import PassageReader from '@/components/passage-reader';
import SightWordAssessment from '@/components/sight-word-assessment';
import SaveIndicator from '@/components/save-indicator';

function useAutoSave(sections: SessionSection[], session: Session | null) {
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sectionsRef = useRef(sections);
  const sessionRef = useRef(session);

  sectionsRef.current = sections;
  sessionRef.current = session;

  const save = useCallback(() => {
    setSaveStatus('saving');
    try {
      for (const s of sectionsRef.current) {
        saveSection(s);
      }
      if (sessionRef.current) {
        updateSession(sessionRef.current.id, {
          session_notes: sessionRef.current.session_notes,
          phonology_notes: sessionRef.current.phonology_notes,
        });
      }
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
    }
  }, []);

  const debouncedSave = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(save, 500);
  }, [save]);

  return { saveStatus, debouncedSave };
}

export default function CollectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: sessionId } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [sections, setSections] = useState<SessionSection[]>([]);
  const [loaded, setLoaded] = useState(false);

  const { saveStatus, debouncedSave } = useAutoSave(sections, session);

  useEffect(() => {
    const sess = getSession(sessionId);
    if (sess) {
      setSession(sess);
      setStudent(STUDENTS.find((s) => s.id === sess.student_id) || null);
      setSections(getSectionsForSession(sessionId));
    }
    setLoaded(true);
  }, [sessionId]);

  const updateSectionData = (sectionId: string, data: Record<string, unknown>) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, data } : s))
    );
    debouncedSave();
  };

  const updateSessionField = (field: 'session_notes' | 'phonology_notes', value: string) => {
    setSession((prev) => (prev ? { ...prev, [field]: value } : prev));
    debouncedSave();
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Loading...</p>
      </div>
    );
  }

  if (!session || !student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Session not found</p>
      </div>
    );
  }

  // Find sections by type
  const sightWordSection = sections.find((s) => s.section_type === 'sight_word_screening');
  const phonicsSections = sections.filter((s) => s.section_type === 'phonics_instruction');
  const ranWordsSection = sections.find((s) => s.section_type === 'fluency_ran_words');
  const ranPhrasesSection = sections.find((s) => s.section_type === 'fluency_ran_phrases');
  const passageSection = sections.find((s) => s.section_type === 'passage_running_record');
  const comprehensionSection = sections.find((s) => s.section_type === 'comprehension');

  const passageText = ((passageSection?.config as Record<string, unknown>)?.passage_text as string) || '';
  const hasPassageText = passageText.trim().length > 0;

  // Sight word badge
  const sw = sightWordSection?.data as Record<string, unknown> | undefined;
  const swScreening = (sw?.screening || {}) as Record<string, string>;
  const swScreenedCount = Object.keys(swScreening).length;
  const swCorrect = Object.values(swScreening).filter((v) => v === 'correct').length;
  const swErrors = Object.values(swScreening).filter((v) => v === 'incorrect').length;
  const swBadge = swScreenedCount > 0 ? `${swCorrect}✓ ${swErrors}✗` : null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sticky header */}
      <div
        className="sticky top-0 z-10 bg-white px-5 py-2.5 flex items-center justify-between"
        style={{ borderBottom: '1px solid #e2e8f0' }}
      >
        <button
          onClick={() => router.push(`/session/setup?student=${student.id}`)}
          className="bg-transparent border-none cursor-pointer text-sm font-semibold"
          style={{ color: '#3b82f6' }}
        >
          ← Setup
        </button>
        <div className="text-center">
          <div className="font-heading text-base text-slate-900">{student.name}</div>
          <div className="text-xs text-slate-500 flex items-center gap-2 justify-center">
            {session.session_date}
            <SaveIndicator status={saveStatus} />
          </div>
        </div>
        <button
          onClick={() => router.push(`/session/${sessionId}/summary`)}
          className="tap-target px-3.5 py-1.5 rounded-lg border-none text-white font-semibold text-xs cursor-pointer"
          style={{ background: '#22c55e' }}
        >
          Done ✓
        </button>
      </div>

      <div style={{ maxWidth: '700px' }} className="mx-auto px-5 py-4">
        {/* Phonology & Phonics Review */}
        <Section title="Phonology & Phonics Review" color="#f59e0b">
          <textarea
            placeholder="Notes on vowel sounds review, CVC words, word family drills..."
            value={session.phonology_notes || ''}
            onChange={(e) => updateSessionField('phonology_notes', e.target.value)}
            className="w-full min-h-20 px-3.5 py-2.5 rounded-lg text-sm resize-y"
            style={{ border: '1px solid #cbd5e1', fontFamily: 'inherit', boxSizing: 'border-box' }}
          />
        </Section>

        {/* Sight Words */}
        {sightWordSection && (
          <Section title="Sight Words — Fry First 100" color="#f59e0b" badge={swBadge}>
            <SightWordAssessment
              data={{
                screening: (sightWordSection.data.screening || {}) as Record<string, 'correct' | 'incorrect'>,
                workingSet: (sightWordSection.data.workingSet || []) as string[],
                errorTrials: (sightWordSection.data.errorTrials || {}) as TrialData,
              }}
              onDataChange={(newData: SightWordData) =>
                updateSectionData(sightWordSection.id, newData as unknown as Record<string, unknown>)
              }
            />
          </Section>
        )}

        {/* Phonics sections */}
        {phonicsSections.map((section) => {
          const cfg = section.config as Record<string, unknown>;
          const words = (cfg.words || []) as string[];
          const trials = ((section.data.trials || {}) as TrialData);
          const lessonNum = cfg.lesson_number || 1;
          const skill = (cfg.skill as string) || `Lesson ${lessonNum}`;
          return (
            <Section
              key={section.id}
              title={`Phonics: ${skill}`}
              color={Number(lessonNum) === 2 ? '#a78bfa' : '#8b5cf6'}
            >
              <div className="text-xs text-slate-500 mb-1">
                Level: <strong>{cfg.level as string}</strong> · Lesson:{' '}
                <strong>{cfg.lesson as string}</strong> · Skill:{' '}
                <strong>{cfg.skill as string}</strong>
              </div>
              <TrialGrid
                words={words}
                trials={trials}
                onTrialsChange={(t) =>
                  updateSectionData(section.id, { ...section.data, trials: t })
                }
              />
            </Section>
          );
        })}

        {/* Fluency section */}
        <Section
          title={`Fluency: ${(passageSection?.config as Record<string, unknown>)?.passage_title || 'Passage'}`}
          color="#0ea5e9"
        >
          {passageSection && (
            <div className="text-xs text-slate-500 mb-3">
              Text:{' '}
              <strong>
                {(passageSection.config as Record<string, unknown>).passage_title as string}
              </strong>{' '}
              · Skill:{' '}
              <strong>
                {(passageSection.config as Record<string, unknown>).skill as string}
              </strong>
              {Boolean((passageSection.config as Record<string, unknown>).level) && (
                <>
                  {' '}
                  · Level:{' '}
                  <strong>
                    {(passageSection.config as Record<string, unknown>).level as string}
                  </strong>
                </>
              )}
            </div>
          )}

          {/* RAN Words */}
          {ranWordsSection && ((ranWordsSection.config as Record<string, unknown>).words as string[])?.length > 0 && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2" style={{ color: '#0369a1' }}>
                RAN — Words
              </div>
              <TrialGrid
                words={
                  ((ranWordsSection.config as Record<string, unknown>).words as string[]) || []
                }
                trials={(ranWordsSection.data.trials || {}) as TrialData}
                onTrialsChange={(t) =>
                  updateSectionData(ranWordsSection.id, {
                    ...ranWordsSection.data,
                    trials: t,
                  })
                }
              />
            </div>
          )}

          {/* RAN Phrases */}
          {ranPhrasesSection && ((ranPhrasesSection.config as Record<string, unknown>).phrases as string[])?.length > 0 && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2" style={{ color: '#0369a1' }}>
                RAN — Phrases
              </div>
              <PhraseGrid
                phrases={
                  ((ranPhrasesSection.config as Record<string, unknown>).phrases as string[]) || []
                }
                trials={(ranPhrasesSection.data.trials || []) as { phrase: string; attempts: ('correct' | 'incorrect')[] }[]}
                onTrialsChange={(t) =>
                  updateSectionData(ranPhrasesSection.id, {
                    ...ranPhrasesSection.data,
                    trials: t,
                  })
                }
              />
            </div>
          )}

          {/* Passage Running Record */}
          {passageSection && (
            <div>
              <div className="text-sm font-semibold mb-2" style={{ color: '#0369a1' }}>
                Passage Running Record
              </div>
              {hasPassageText ? (
                // Interactive mode: passage text available
                ((passageSection.data.reads || []) as { label: string; total_words: string; errors: string; time_seconds: number; error_words?: number[] }[]).map(
                  (read, idx) => (
                    <PassageReader
                      key={idx}
                      label={read.label}
                      passageText={passageText}
                      data={{
                        total_words: read.total_words,
                        errors: read.errors,
                        time_seconds: read.time_seconds,
                        error_words: read.error_words || [],
                      }}
                      onDataChange={(d) => {
                        const reads = [
                          ...((passageSection.data.reads || []) as { label: string; total_words: string; errors: string; time_seconds: number; error_words?: number[] }[]),
                        ];
                        reads[idx] = { ...reads[idx], ...d };
                        updateSectionData(passageSection.id, {
                          ...passageSection.data,
                          reads,
                        });
                      }}
                    />
                  )
                )
              ) : (
                // Manual mode: no passage text, use WCPMTimer
                ((passageSection.data.reads || []) as { label: string; total_words: string; errors: string; time_seconds: number }[]).map(
                  (read, idx) => (
                    <WCPMTimer
                      key={idx}
                      label={read.label}
                      data={{
                        total_words: read.total_words,
                        errors: read.errors,
                        time_seconds: read.time_seconds,
                      }}
                      onDataChange={(d) => {
                        const reads = [
                          ...((passageSection.data.reads || []) as { label: string; total_words: string; errors: string; time_seconds: number }[]),
                        ];
                        reads[idx] = { ...reads[idx], ...d };
                        updateSectionData(passageSection.id, {
                          ...passageSection.data,
                          reads,
                        });
                      }}
                    />
                  )
                )
              )}
            </div>
          )}
        </Section>

        {/* Comprehension */}
        {comprehensionSection && (
          <Section title="Comprehension" color="#10b981">
            {(() => {
              const questions = (comprehensionSection.config as Record<string, unknown>)
                .questions as Record<string, string> | undefined;
              const responses = (comprehensionSection.data.responses || {}) as Record<
                string,
                string
              >;
              if (!questions) return null;
              return (
                <div className="grid gap-3.5">
                  {Object.entries(questions).map(([key, question]) => {
                    if (!question) return null;
                    return (
                      <div key={key}>
                        <div
                          className="text-xs font-semibold mb-1 capitalize"
                          style={{ color: '#047857' }}
                        >
                          {key}: {question}
                        </div>
                        <textarea
                          value={responses[key] || ''}
                          onChange={(e) =>
                            updateSectionData(comprehensionSection.id, {
                              ...comprehensionSection.data,
                              responses: { ...responses, [key]: e.target.value },
                            })
                          }
                          placeholder="Student's response..."
                          className="w-full min-h-15 px-2.5 py-2 rounded-lg text-sm resize-y"
                          style={{
                            border: '1px solid #cbd5e1',
                            fontFamily: 'inherit',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </Section>
        )}

        {/* Vocabulary & Session Notes */}
        <Section title="Vocabulary & Session Notes" color="#64748b">
          <textarea
            placeholder="Vocabulary, behavioral notes, observations..."
            value={session.session_notes || ''}
            onChange={(e) => updateSessionField('session_notes', e.target.value)}
            className="w-full min-h-24 px-3.5 py-2.5 rounded-lg text-sm resize-y"
            style={{ border: '1px solid #cbd5e1', fontFamily: 'inherit', boxSizing: 'border-box' }}
          />
        </Section>

        <button
          onClick={() => router.push(`/session/${sessionId}/summary`)}
          className="w-full py-4 rounded-xl border-none text-white text-lg font-bold cursor-pointer mb-10 tap-target"
          style={{ background: '#22c55e', boxShadow: '0 4px 12px rgba(34,197,94,0.3)' }}
        >
          Review & Export →
        </button>
      </div>
    </div>
  );
}
