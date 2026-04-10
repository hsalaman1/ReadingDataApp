'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { STUDENTS } from '@/lib/constants';
import { Session, SessionSection, Student, SessionReport } from '@/lib/types';
import { getSession, getSectionsForSession, updateSession } from '@/lib/storage';
import { generateReport } from '@/lib/report';
import { exportAsWord, exportAsPdf } from '@/lib/export';

const pctStr = (c: number, t: number) =>
  t === 0 ? '—' : `${Math.round((c / t) * 100)}%`;

export default function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: sessionId } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [sections, setSections] = useState<SessionSection[]>([]);
  const [report, setReport] = useState<SessionReport | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sess = getSession(sessionId);
    if (sess) {
      setSession(sess);
      const stu = STUDENTS.find((s) => s.id === sess.student_id) || null;
      setStudent(stu);
      const secs = getSectionsForSession(sessionId);
      setSections(secs);

      if (stu) {
        const r = sess.report || generateReport(sess, secs, stu);
        setReport(r);
      }
    }
  }, [sessionId]);

  if (!session || !student || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Loading...</p>
      </div>
    );
  }

  const exportJSON = () => {
    const obj = { session, sections, report, generated_at: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student.initials}_${session.session_date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveReport = () => {
    const freshReport = generateReport(session, sections, student);
    setReport(freshReport);
    updateSession(sessionId, { report: freshReport, status: 'completed' });
    setSaved(true);
  };

  const saveAndClose = () => {
    saveReport();
    router.push('/');
  };

  const cardClass = 'bg-white px-4 py-3.5 rounded-xl';
  const cardStyle = { border: '1px solid #e2e8f0' };

  return (
    <div className="min-h-screen bg-slate-50">
      <div style={{ maxWidth: '600px' }} className="mx-auto px-5 py-5">
        <button
          onClick={() => router.push(`/session/${sessionId}/collect`)}
          className="bg-transparent border-none cursor-pointer text-sm font-semibold mb-4"
          style={{ color: '#3b82f6' }}
        >
          ← Back to Collection
        </button>

        <h2 className="font-heading text-2xl m-0 mb-1">Session Summary</h2>
        <div className="text-sm text-slate-500 mb-6">
          {student.name} · {session.session_date}
        </div>

        <div className="grid gap-2.5 mb-5">
          {/* Sight Words */}
          {report.sections.sight_words && report.sections.sight_words.screened > 0 && (
            <div className={cardClass} style={cardStyle}>
              <div className="font-semibold text-sm text-slate-900 mb-2">
                Sight Words — Fry First 100
              </div>
              <div className="flex gap-5 flex-wrap">
                <div>
                  <div className="text-xs text-slate-500">Screening</div>
                  <div className="font-data font-bold text-xl text-green-500">
                    {report.sections.sight_words.correct}/{report.sections.sight_words.screened}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({pctStr(report.sections.sight_words.correct, report.sections.sight_words.screened)})
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Errors</div>
                  <div className="font-data font-bold text-xl text-red-500">
                    {report.sections.sight_words.errors}
                  </div>
                </div>
                {report.sections.sight_words.working_set_size > 0 && (
                  <div>
                    <div className="text-xs text-slate-500">Working Set</div>
                    <div className="font-data font-bold text-xl" style={{ color: '#f59e0b' }}>
                      {report.sections.sight_words.working_set_size}
                    </div>
                  </div>
                )}
                {report.sections.sight_words.working_set_size > 0 && (
                  <div>
                    <div className="text-xs text-slate-500">Correction</div>
                    <div className="font-data font-bold text-xl" style={{ color: '#f59e0b' }}>
                      {report.sections.sight_words.error_correction_accuracy}%
                    </div>
                  </div>
                )}
              </div>
              {report.sections.sight_words.errors > 0 && (() => {
                const swSection = sections.find((s) => s.section_type === 'sight_word_screening');
                const screening = (swSection?.data?.screening || {}) as Record<string, string>;
                const errorWords = Object.entries(screening)
                  .filter(([, v]) => v === 'incorrect')
                  .map(([w]) => w);
                return (
                  <div className="mt-2 text-xs text-red-800">
                    <strong>Errors:</strong> {errorWords.join(', ')}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Phonics */}
          {report.sections.phonics.map((p, i) =>
            p.total > 0 ? (
              <div
                key={i}
                className={`${cardClass} flex justify-between items-center`}
                style={cardStyle}
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">
                    Phonics: {p.skill}
                  </div>
                  <div className="text-xs text-slate-500">{p.level}</div>
                </div>
                <div className="text-right">
                  <div className="font-data font-bold text-xl" style={{ color: '#8b5cf6' }}>
                    {p.accuracy_pct}%
                  </div>
                  <div className="text-xs text-slate-500">
                    {p.correct}/{p.total}
                  </div>
                </div>
              </div>
            ) : null
          )}

          {/* RAN Words */}
          {report.sections.ran_words && report.sections.ran_words.total > 0 && (
            <div
              className={`${cardClass} flex justify-between items-center`}
              style={cardStyle}
            >
              <div>
                <div className="font-semibold text-sm text-slate-900">RAN — Words</div>
              </div>
              <div className="text-right">
                <div className="font-data font-bold text-xl" style={{ color: '#0ea5e9' }}>
                  {report.sections.ran_words.accuracy_pct}%
                </div>
                <div className="text-xs text-slate-500">
                  {report.sections.ran_words.correct}/{report.sections.ran_words.total}
                </div>
              </div>
            </div>
          )}

          {/* RAN Phrases */}
          {report.sections.ran_phrases && report.sections.ran_phrases.total > 0 && (
            <div
              className={`${cardClass} flex justify-between items-center`}
              style={cardStyle}
            >
              <div>
                <div className="font-semibold text-sm text-slate-900">RAN — Phrases</div>
              </div>
              <div className="text-right">
                <div className="font-data font-bold text-xl" style={{ color: '#0ea5e9' }}>
                  {report.sections.ran_phrases.accuracy_pct}%
                </div>
                <div className="text-xs text-slate-500">
                  {report.sections.ran_phrases.correct}/{report.sections.ran_phrases.total}
                </div>
              </div>
            </div>
          )}

          {/* Passage */}
          {report.sections.passage && (
            <div className={cardClass} style={cardStyle}>
              <div className="font-semibold text-sm text-slate-900 mb-2">
                Passage: {report.sections.passage.title}
              </div>
              <div className="flex gap-5 flex-wrap">
                {report.sections.passage.reads.map((r, i) => (
                  <div key={i}>
                    <div className="text-xs text-slate-500">{r.label}</div>
                    <div className="font-data font-bold text-xl" style={{ color: '#0ea5e9' }}>
                      {r.wcpm}{' '}
                      <span className="text-xs font-normal">WCPM</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {r.accuracy_pct}% accuracy
                    </div>
                  </div>
                ))}
                {report.sections.passage.reads.length >= 2 && (
                  <div>
                    <div className="text-xs text-slate-500">Growth</div>
                    <div
                      className="font-data font-bold text-xl"
                      style={{
                        color:
                          report.sections.passage.growth_wcpm >= 0 ? '#22c55e' : '#ef4444',
                      }}
                    >
                      {report.sections.passage.growth_wcpm > 0 ? '+' : ''}
                      {report.sections.passage.growth_wcpm}
                    </div>
                  </div>
                )}
              </div>
              {report.sections.passage.error_details && report.sections.passage.error_details.length > 0 && (
                <div className="mt-2">
                  {report.sections.passage.error_details.map((detail, i) => (
                    <div key={i} className="text-xs text-red-800 mt-1">
                      <strong>{detail.read_label} errors:</strong> {detail.error_words.join(', ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Comprehension */}
          {report.sections.comprehension && (
            <div className={cardClass} style={cardStyle}>
              <div className="font-semibold text-sm text-slate-900 mb-2">Comprehension</div>
              {Object.entries(report.sections.comprehension.responses).map(([key, val]) =>
                val ? (
                  <div key={key} className="mb-2 last:mb-0">
                    <div className="text-xs font-semibold capitalize" style={{ color: '#047857' }}>
                      {key}
                    </div>
                    <div className="text-sm text-slate-600">{val}</div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>

        {/* Notes */}
        {session.session_notes && (
          <div className={`${cardClass} mb-5`} style={cardStyle}>
            <div className="font-semibold text-sm text-slate-900 mb-1.5">Session Notes</div>
            <div className="text-sm text-slate-600 whitespace-pre-wrap">
              {session.session_notes}
            </div>
          </div>
        )}

        {session.phonology_notes && (
          <div className={`${cardClass} mb-5`} style={cardStyle}>
            <div className="font-semibold text-sm text-slate-900 mb-1.5">
              Phonology & Phonics Review Notes
            </div>
            <div className="text-sm text-slate-600 whitespace-pre-wrap">
              {session.phonology_notes}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid gap-2.5">
          <button
            onClick={saveReport}
            className="w-full py-4 rounded-xl border-none text-white text-base font-bold cursor-pointer tap-target"
            style={{ background: '#22c55e', boxShadow: '0 4px 12px rgba(34,197,94,0.3)' }}
          >
            {saved ? 'Report Saved ✓' : 'Save Report'}
          </button>

          {/* Export section */}
          <div
            className="rounded-xl px-4 py-3.5"
            style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}
          >
            <div className="text-xs font-semibold text-slate-500 mb-2.5">
              Export Session
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                onClick={() => exportAsWord(report, session, sections, student, false)}
                className="py-3 rounded-lg text-xs font-semibold cursor-pointer text-white"
                style={{ background: '#3b82f6', border: 'none' }}
              >
                Word — Parent Note
              </button>
              <button
                onClick={() => exportAsWord(report, session, sections, student, true)}
                className="py-3 rounded-lg text-xs font-semibold cursor-pointer text-white"
                style={{ background: '#1e40af', border: 'none' }}
              >
                Word — Detailed
              </button>
              <button
                onClick={() => exportAsPdf(report, session, sections, student, false)}
                className="py-3 rounded-lg text-xs font-semibold cursor-pointer text-white"
                style={{ background: '#ef4444', border: 'none' }}
              >
                PDF — Parent Note
              </button>
              <button
                onClick={() => exportAsPdf(report, session, sections, student, true)}
                className="py-3 rounded-lg text-xs font-semibold cursor-pointer text-white"
                style={{ background: '#b91c1c', border: 'none' }}
              >
                PDF — Detailed
              </button>
            </div>
            <button
              onClick={exportJSON}
              className="w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer text-slate-600 bg-white"
              style={{ border: '1px solid #e2e8f0' }}
            >
              Export Raw Data (JSON)
            </button>
          </div>

          <button
            onClick={saveAndClose}
            className="w-full py-3.5 rounded-xl text-slate-500 text-sm font-semibold cursor-pointer bg-white"
            style={{ border: '1px solid #e2e8f0' }}
          >
            Save & Close
          </button>
          <button
            onClick={() => router.push('/')}
            className="w-full py-3.5 rounded-xl text-slate-400 text-sm font-semibold cursor-pointer bg-white"
            style={{ border: '1px solid #e2e8f0' }}
          >
            Start New Session
          </button>
        </div>
      </div>
    </div>
  );
}
