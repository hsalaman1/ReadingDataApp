import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from 'docx';
import { jsPDF } from 'jspdf';
import { Session, SessionSection, Student, SessionReport, TrialData } from './types';

// Helper to trigger file download
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Get error words from sections for "practice at home"
function getPracticeWords(sections: SessionSection[], report?: SessionReport): string[] {
  const words: string[] = [];
  for (const section of sections) {
    const data = section.data as Record<string, unknown>;
    if (section.section_type === 'phonics_instruction') {
      const trials = (data.trials || {}) as TrialData;
      for (const [word, results] of Object.entries(trials)) {
        const lastResult = results[results.length - 1];
        if (lastResult === 'incorrect') words.push(word);
      }
    }
    if (section.section_type === 'sight_word_screening') {
      const workingSet = (data.workingSet || []) as string[];
      words.push(...workingSet);
    }
    if (section.section_type === 'fluency_ran_words') {
      const trials = (data.trials || {}) as TrialData;
      for (const [word, results] of Object.entries(trials)) {
        const lastResult = results[results.length - 1];
        if (lastResult === 'incorrect') words.push(word);
      }
    }
  }
  // Include passage error words from report
  if (report?.sections.passage?.error_details) {
    for (const detail of report.sections.passage.error_details) {
      words.push(...detail.error_words);
    }
  }
  return [...new Set(words)];
}

// Get word-level detail for detailed export
function getWordTrialDetails(sections: SessionSection[]): {
  sectionName: string;
  words: { word: string; results: string[] }[];
}[] {
  const details: { sectionName: string; words: { word: string; results: string[] }[] }[] = [];
  for (const section of sections) {
    const data = section.data as Record<string, unknown>;
    const cfg = section.config as Record<string, unknown>;
    if (section.section_type === 'phonics_instruction') {
      const trials = (data.trials || {}) as TrialData;
      const entries = Object.entries(trials);
      if (entries.length > 0) {
        details.push({
          sectionName: `Phonics: ${(cfg.skill as string) || 'Lesson'}`,
          words: entries.map(([word, results]) => ({ word, results })),
        });
      }
    }
    if (section.section_type === 'fluency_ran_words') {
      const trials = (data.trials || {}) as TrialData;
      const entries = Object.entries(trials);
      if (entries.length > 0) {
        details.push({
          sectionName: 'RAN Words',
          words: entries.map(([word, results]) => ({ word, results })),
        });
      }
    }
  }
  return details;
}

function getSightWordScreeningDetails(sections: SessionSection[]): {
  correct: string[];
  incorrect: string[];
} | null {
  const sw = sections.find((s) => s.section_type === 'sight_word_screening');
  if (!sw) return null;
  const screening = ((sw.data as Record<string, unknown>).screening || {}) as Record<string, string>;
  const correct: string[] = [];
  const incorrect: string[] = [];
  for (const [word, result] of Object.entries(screening)) {
    if (result === 'correct') correct.push(word);
    else incorrect.push(word);
  }
  if (correct.length === 0 && incorrect.length === 0) return null;
  return { correct, incorrect };
}

// ============================================================
// WORD EXPORT
// ============================================================

export async function exportAsWord(
  report: SessionReport,
  session: Session,
  sections: SessionSection[],
  student: Student,
  detailed: boolean
): Promise<void> {
  const children: Paragraph[] = [];


  if (!detailed) {
    // --- PARENT TAKE-HOME SUMMARY ---
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Reading Session Note', bold: true, size: 32 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({ text: `${student.name}  •  ${session.session_date}`, size: 22, color: '666666' }),
        ],
      }),
      new Paragraph({ children: [] }), // spacer

      // What we worked on
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: 'What We Worked On Today', bold: true })],
      })
    );

    const skills: string[] = [];
    for (const p of report.sections.phonics) {
      if (p.skill) skills.push(`Phonics: ${p.skill}`);
    }
    if (report.sections.passage?.title) {
      skills.push(`Reading passage: ${report.sections.passage.title}`);
    }
    if (report.sections.sight_words && report.sections.sight_words.screened > 0) {
      skills.push('Sight word practice');
    }
    if (report.sections.ran_words) skills.push('Rapid word reading');
    if (report.sections.ran_phrases) skills.push('Rapid phrase reading');
    if (report.sections.comprehension) skills.push('Reading comprehension');

    for (const skill of skills) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun({ text: skill, size: 22 })],
        })
      );
    }

    children.push(new Paragraph({ children: [] }));

    // Key Results
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: 'Key Results', bold: true })],
      })
    );

    for (const p of report.sections.phonics) {
      if (p.total > 0) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              new TextRun({ text: `Phonics (${p.skill}): ${p.accuracy_pct}% accuracy (${p.correct}/${p.total} correct)`, size: 22 }),
            ],
          })
        );
      }
    }

    if (report.sections.passage) {
      const reads = report.sections.passage.reads;
      if (reads.length > 0) {
        const last = reads[reads.length - 1];
        let text = `Read at ${last.wcpm} words correct per minute`;
        if (report.sections.passage.growth_wcpm > 0) {
          text += ` (improved by ${report.sections.passage.growth_wcpm} from first read!)`;
        }
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text, size: 22 })],
          })
        );
      }
    }

    if (report.sections.sight_words && report.sections.sight_words.screened > 0) {
      const sw = report.sections.sight_words;
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({
              text: `Sight words: knew ${sw.correct} out of ${sw.screened} words`,
              size: 22,
            }),
          ],
        })
      );
    }

    if (report.sections.ran_words && report.sections.ran_words.total > 0) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({
              text: `Rapid word reading: ${report.sections.ran_words.accuracy_pct}% accuracy`,
              size: 22,
            }),
          ],
        })
      );
    }

    children.push(new Paragraph({ children: [] }));

    // Practice at home
    const practiceWords = getPracticeWords(sections, report);
    if (practiceWords.length > 0) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Practice at Home', bold: true })],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: 'Please practice reading these words with your child:',
              size: 22,
              color: '666666',
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 100 },
          children: [new TextRun({ text: practiceWords.join(',  '), size: 24, bold: true })],
        })
      );
      children.push(new Paragraph({ children: [] }));
    }

    // Notes
    if (session.session_notes) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Notes', bold: true })],
        }),
        new Paragraph({
          children: [new TextRun({ text: session.session_notes, size: 22 })],
        })
      );
    }
  } else {
    // --- DETAILED CLINICAL EXPORT ---
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Session Report — Detailed', bold: true, size: 32 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: `${student.name}  •  ${session.session_date}`,
            size: 22,
            color: '666666',
          }),
        ],
      }),
      new Paragraph({ children: [] })
    );

    // Sight Words
    if (report.sections.sight_words && report.sections.sight_words.screened > 0) {
      const sw = report.sections.sight_words;
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Sight Words — Fry First 100', bold: true })],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Screening: ${sw.correct}/${sw.screened} correct (${Math.round((sw.correct / sw.screened) * 100)}%)`, size: 22 }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Errors: ${sw.errors}  |  Working set: ${sw.working_set_size}  |  Error correction: ${sw.error_correction_accuracy}%`, size: 22 }),
          ],
        })
      );

      const swDetails = getSightWordScreeningDetails(sections);
      if (swDetails) {
        if (swDetails.incorrect.length > 0) {
          children.push(
            new Paragraph({
              spacing: { before: 100 },
              children: [
                new TextRun({ text: 'Error words: ', bold: true, size: 20 }),
                new TextRun({ text: swDetails.incorrect.join(', '), size: 20, color: 'cc0000' }),
              ],
            })
          );
        }
      }
      children.push(new Paragraph({ children: [] }));
    }

    // Phonics
    for (const p of report.sections.phonics) {
      if (p.total > 0) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ text: `Phonics: ${p.skill} (${p.level})`, bold: true })],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Accuracy: ${p.accuracy_pct}% (${p.correct}/${p.total})`, size: 22 }),
            ],
          })
        );
      }
    }

    // Word-level trial details
    const trialDetails = getWordTrialDetails(sections);
    for (const detail of trialDetails) {
      children.push(
        new Paragraph({
          spacing: { before: 100 },
          children: [new TextRun({ text: `${detail.sectionName} — Word-Level Results:`, size: 20, bold: true })],
        })
      );
      for (const w of detail.words) {
        const lastResult = w.results[w.results.length - 1];
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              new TextRun({ text: `${w.word}: `, bold: true, size: 20 }),
              new TextRun({
                text: w.results.join(', '),
                size: 20,
                color: lastResult === 'correct' ? '16a34a' : 'dc2626',
              }),
            ],
          })
        );
      }
    }

    children.push(new Paragraph({ children: [] }));

    // RAN
    if (report.sections.ran_words && report.sections.ran_words.total > 0) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'RAN Words', bold: true })],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `Accuracy: ${report.sections.ran_words.accuracy_pct}% (${report.sections.ran_words.correct}/${report.sections.ran_words.total})`,
              size: 22,
            }),
          ],
        })
      );
    }

    if (report.sections.ran_phrases && report.sections.ran_phrases.total > 0) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'RAN Phrases', bold: true })],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `Accuracy: ${report.sections.ran_phrases.accuracy_pct}% (${report.sections.ran_phrases.correct}/${report.sections.ran_phrases.total})`,
              size: 22,
            }),
          ],
        })
      );
    }

    // Passage
    if (report.sections.passage) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: `Passage: ${report.sections.passage.title}`, bold: true })],
        })
      );
      for (const r of report.sections.passage.reads) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${r.label}: ${r.wcpm} WCPM, ${r.accuracy_pct}% accuracy (${r.total_words} words, ${r.errors} errors, ${r.time_seconds}s)`,
                size: 22,
              }),
            ],
          })
        );
      }
      if (report.sections.passage.growth_wcpm !== 0) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `Growth: ${report.sections.passage.growth_wcpm > 0 ? '+' : ''}${report.sections.passage.growth_wcpm} WCPM`,
                size: 22,
                bold: true,
                color: report.sections.passage.growth_wcpm >= 0 ? '16a34a' : 'dc2626',
              }),
            ],
          })
        );
      }
      if (report.sections.passage.error_details) {
        for (const detail of report.sections.passage.error_details) {
          if (detail.error_words.length > 0) {
            children.push(
              new Paragraph({
                spacing: { before: 100 },
                children: [
                  new TextRun({ text: `${detail.read_label} — Error Words: `, bold: true, size: 20 }),
                  new TextRun({ text: detail.error_words.join(', '), size: 20, color: 'dc2626' }),
                ],
              })
            );
          }
        }
      }
      children.push(new Paragraph({ children: [] }));
    }

    // Comprehension
    if (report.sections.comprehension) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Comprehension', bold: true })],
        })
      );
      for (const [key, val] of Object.entries(report.sections.comprehension.responses)) {
        if (val) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: `${key}: `, bold: true, size: 22 }),
                new TextRun({ text: val, size: 22 }),
              ],
            })
          );
        }
      }
      children.push(new Paragraph({ children: [] }));
    }

    // Notes
    if (session.session_notes) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Session Notes', bold: true })],
        }),
        new Paragraph({ children: [new TextRun({ text: session.session_notes, size: 22 })] })
      );
    }
    if (session.phonology_notes) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Phonology Notes', bold: true })],
        }),
        new Paragraph({ children: [new TextRun({ text: session.phonology_notes, size: 22 })] })
      );
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  const suffix = detailed ? 'detailed' : 'summary';
  downloadBlob(blob, `${student.initials}_${session.session_date}_${suffix}.docx`);
}

// ============================================================
// PDF EXPORT
// ============================================================

export function exportAsPdf(
  report: SessionReport,
  session: Session,
  sections: SessionSection[],
  student: Student,
  detailed: boolean
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = 20;

  const checkPage = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 15) {
      doc.addPage();
      y = 20;
    }
  };

  const addTitle = (text: string) => {
    checkPage(15);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(text, pageWidth / 2, y, { align: 'center' });
    y += 8;
  };

  const addSubtitle = (text: string) => {
    checkPage(10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(text, pageWidth / 2, y, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    y += 8;
  };

  const addHeading = (text: string) => {
    checkPage(12);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(text, margin, y);
    y += 7;
  };

  const addText = (text: string, indent = 0) => {
    checkPage(8);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(text, maxWidth - indent);
    for (const line of lines) {
      checkPage(6);
      doc.text(line, margin + indent, y);
      y += 5;
    }
    y += 1;
  };

  const addBullet = (text: string) => {
    checkPage(8);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('•', margin + 2, y);
    const lines = doc.splitTextToSize(text, maxWidth - 8);
    for (let i = 0; i < lines.length; i++) {
      checkPage(6);
      doc.text(lines[i], margin + 8, y);
      y += 5;
    }
    y += 1;
  };



  if (!detailed) {
    // --- PARENT TAKE-HOME ---
    addTitle('Reading Session Note');
    addSubtitle(`${student.name}  •  ${session.session_date}`);
    y += 4;

    addHeading('What We Worked On Today');
    const skills: string[] = [];
    for (const p of report.sections.phonics) {
      if (p.skill) skills.push(`Phonics: ${p.skill}`);
    }
    if (report.sections.passage?.title) skills.push(`Reading passage: ${report.sections.passage.title}`);
    if (report.sections.sight_words && report.sections.sight_words.screened > 0) skills.push('Sight word practice');
    if (report.sections.ran_words) skills.push('Rapid word reading');
    if (report.sections.ran_phrases) skills.push('Rapid phrase reading');
    if (report.sections.comprehension) skills.push('Reading comprehension');
    for (const s of skills) addBullet(s);
    y += 3;

    addHeading('Key Results');
    for (const p of report.sections.phonics) {
      if (p.total > 0) {
        addBullet(`Phonics (${p.skill}): ${p.accuracy_pct}% accuracy (${p.correct}/${p.total} correct)`);
      }
    }
    if (report.sections.passage) {
      const reads = report.sections.passage.reads;
      if (reads.length > 0) {
        const last = reads[reads.length - 1];
        let text = `Read at ${last.wcpm} words correct per minute`;
        if (report.sections.passage.growth_wcpm > 0) {
          text += ` (improved by ${report.sections.passage.growth_wcpm} from first read!)`;
        }
        addBullet(text);
      }
    }
    if (report.sections.sight_words && report.sections.sight_words.screened > 0) {
      addBullet(`Sight words: knew ${report.sections.sight_words.correct} out of ${report.sections.sight_words.screened} words`);
    }
    if (report.sections.ran_words && report.sections.ran_words.total > 0) {
      addBullet(`Rapid word reading: ${report.sections.ran_words.accuracy_pct}% accuracy`);
    }
    y += 3;

    const practiceWords = getPracticeWords(sections, report);
    if (practiceWords.length > 0) {
      addHeading('Practice at Home');
      addText('Please practice reading these words with your child:');
      doc.setFont('helvetica', 'bold');
      addText(practiceWords.join(',  '), 2);
      doc.setFont('helvetica', 'normal');
      y += 3;
    }

    if (session.session_notes) {
      addHeading('Notes');
      addText(session.session_notes);
    }
  } else {
    // --- DETAILED CLINICAL ---
    addTitle('Session Report — Detailed');
    addSubtitle(`${student.name}  •  ${session.session_date}`);
    y += 4;

    if (report.sections.sight_words && report.sections.sight_words.screened > 0) {
      const sw = report.sections.sight_words;
      addHeading('Sight Words — Fry First 100');
      addText(`Screening: ${sw.correct}/${sw.screened} correct (${Math.round((sw.correct / sw.screened) * 100)}%)`);
      addText(`Errors: ${sw.errors}  |  Working set: ${sw.working_set_size}  |  Error correction: ${sw.error_correction_accuracy}%`);
      const swDetails = getSightWordScreeningDetails(sections);
      if (swDetails && swDetails.incorrect.length > 0) {
        doc.setTextColor(200, 0, 0);
        addText(`Error words: ${swDetails.incorrect.join(', ')}`);
        doc.setTextColor(0, 0, 0);
      }
      y += 3;
    }

    for (const p of report.sections.phonics) {
      if (p.total > 0) {
        addHeading(`Phonics: ${p.skill} (${p.level})`);
        addText(`Accuracy: ${p.accuracy_pct}% (${p.correct}/${p.total})`);
      }
    }

    const trialDetails = getWordTrialDetails(sections);
    for (const detail of trialDetails) {
      checkPage(10);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(`${detail.sectionName} — Word-Level Results:`, margin + 2, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      for (const w of detail.words) {
        checkPage(6);
        addBullet(`${w.word}: ${w.results.join(', ')}`);
      }
      y += 2;
    }

    if (report.sections.ran_words && report.sections.ran_words.total > 0) {
      addHeading('RAN Words');
      addText(`Accuracy: ${report.sections.ran_words.accuracy_pct}% (${report.sections.ran_words.correct}/${report.sections.ran_words.total})`);
    }

    if (report.sections.ran_phrases && report.sections.ran_phrases.total > 0) {
      addHeading('RAN Phrases');
      addText(`Accuracy: ${report.sections.ran_phrases.accuracy_pct}% (${report.sections.ran_phrases.correct}/${report.sections.ran_phrases.total})`);
    }

    if (report.sections.passage) {
      addHeading(`Passage: ${report.sections.passage.title}`);
      for (const r of report.sections.passage.reads) {
        addText(`${r.label}: ${r.wcpm} WCPM, ${r.accuracy_pct}% accuracy (${r.total_words} words, ${r.errors} errors, ${r.time_seconds}s)`);
      }
      if (report.sections.passage.growth_wcpm !== 0) {
        const g = report.sections.passage.growth_wcpm;
        doc.setFont('helvetica', 'bold');
        addText(`Growth: ${g > 0 ? '+' : ''}${g} WCPM`);
        doc.setFont('helvetica', 'normal');
      }
      if (report.sections.passage.error_details) {
        for (const detail of report.sections.passage.error_details) {
          if (detail.error_words.length > 0) {
            doc.setTextColor(200, 0, 0);
            addText(`${detail.read_label} — Error Words: ${detail.error_words.join(', ')}`);
            doc.setTextColor(0, 0, 0);
          }
        }
      }
      y += 3;
    }

    if (report.sections.comprehension) {
      addHeading('Comprehension');
      for (const [key, val] of Object.entries(report.sections.comprehension.responses)) {
        if (val) addText(`${key}: ${val}`);
      }
      y += 3;
    }

    if (session.session_notes) {
      addHeading('Session Notes');
      addText(session.session_notes);
    }
    if (session.phonology_notes) {
      addHeading('Phonology Notes');
      addText(session.phonology_notes);
    }
  }

  const suffix = detailed ? 'detailed' : 'summary';
  doc.save(`${student.initials}_${session.session_date}_${suffix}.pdf`);
}
