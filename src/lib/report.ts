import { Session, SessionSection, Student, SessionReport, TrialData } from './types';

function countTrials(trials: TrialData) {
  const all = Object.values(trials).flat();
  return {
    correct: all.filter((t) => t === 'correct').length,
    total: all.length,
  };
}

function pct(c: number, t: number): number {
  return t === 0 ? 0 : Math.round((c / t) * 100);
}

export function generateReport(
  session: Session,
  sections: SessionSection[],
  student: Student
): SessionReport {
  const report: SessionReport = {
    generated_at: new Date().toISOString(),
    student: {
      initials: student.initials,
      reading_level: student.reading_level || '',
    },
    session_date: session.session_date,
    sections: {
      phonics: [],
    },
  };

  for (const section of sections) {
    const cfg = section.config as Record<string, unknown>;
    const data = section.data as Record<string, unknown>;

    switch (section.section_type) {
      case 'sight_word_screening': {
        const screening = (data.screening || {}) as Record<string, string>;
        const workingSet = (data.workingSet || []) as string[];
        const errorTrials = (data.errorTrials || {}) as TrialData;
        const correct = Object.values(screening).filter((v) => v === 'correct').length;
        const errors = Object.values(screening).filter((v) => v === 'incorrect').length;
        const screened = Object.keys(screening).length;
        const ecStats = countTrials(errorTrials);

        report.sections.sight_words = {
          screened,
          correct,
          errors,
          working_set_size: workingSet.length,
          error_correction_accuracy: pct(ecStats.correct, ecStats.total),
        };
        break;
      }

      case 'phonics_instruction': {
        const trials = (data.trials || {}) as TrialData;
        const stats = countTrials(trials);
        report.sections.phonics.push({
          lesson: Number(cfg.lesson_number) || 1,
          skill: (cfg.skill as string) || '',
          level: (cfg.level as string) || '',
          accuracy_pct: pct(stats.correct, stats.total),
          correct: stats.correct,
          total: stats.total,
        });
        break;
      }

      case 'fluency_ran_words': {
        const trials = (data.trials || {}) as TrialData;
        const stats = countTrials(trials);
        if (stats.total > 0) {
          report.sections.ran_words = {
            accuracy_pct: pct(stats.correct, stats.total),
            correct: stats.correct,
            total: stats.total,
          };
        }
        break;
      }

      case 'fluency_ran_phrases': {
        const trials = (data.trials || []) as { phrase: string; attempts: string[] }[];
        const all = trials.flatMap((t) => t.attempts || []);
        const correct = all.filter((a) => a === 'correct').length;
        if (all.length > 0) {
          report.sections.ran_phrases = {
            accuracy_pct: pct(correct, all.length),
            correct,
            total: all.length,
          };
        }
        break;
      }

      case 'passage_running_record': {
        const reads = (data.reads || []) as {
          label: string;
          total_words: string;
          errors: string;
          time_seconds: number;
          error_words?: number[];
        }[];

        const passageTextRaw = (cfg.passage_text as string) || '';
        const passageWords = passageTextRaw.split(/\s+/).filter(Boolean);

        const passageReads = reads
          .map((r) => {
            const tw = parseInt(r.total_words) || 0;
            const er = parseInt(r.errors) || 0;
            const ts = r.time_seconds || 0;
            const wcpm = ts > 0 && tw > 0 ? Math.round((tw - er) / (ts / 60)) : 0;
            return {
              label: r.label,
              total_words: tw,
              errors: er,
              time_seconds: ts,
              wcpm,
              accuracy_pct: tw > 0 ? pct(tw - er, tw) : 0,
            };
          })
          .filter((r) => r.total_words > 0);

        if (passageReads.length > 0) {
          const growth =
            passageReads.length >= 2
              ? passageReads[1].wcpm - passageReads[0].wcpm
              : 0;

          const errorDetails = reads
            .filter((r) => r.error_words && r.error_words.length > 0)
            .map((r) => ({
              read_label: r.label,
              error_words: (r.error_words || []).map((idx) => passageWords[idx] || `word-${idx}`),
            }));

          report.sections.passage = {
            title: (cfg.passage_title as string) || '',
            reads: passageReads,
            growth_wcpm: growth,
            ...(passageTextRaw ? { passage_text: passageTextRaw } : {}),
            ...(errorDetails.length > 0 ? { error_details: errorDetails } : {}),
          };
        }
        break;
      }

      case 'comprehension': {
        const responses = (data.responses || {}) as Record<string, string>;
        const hasResponses = Object.values(responses).some((v) => v.trim());
        if (hasResponses) {
          report.sections.comprehension = { responses };
        }
        break;
      }
    }
  }

  if (session.session_notes) {
    report.notes = session.session_notes;
  }
  if (session.phonology_notes) {
    report.phonology_notes = session.phonology_notes;
  }

  return report;
}
