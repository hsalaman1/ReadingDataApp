import { Student, SectionType } from './types';

export const FRY_FIRST_100: string[] = [
  "the","of","and","a","to","in","is","you","that","it",
  "he","was","for","on","are","as","with","his","they","I",
  "at","be","this","have","from","or","one","had","by","words",
  "but","not","what","all","were","we","when","your","can","said",
  "there","use","an","each","which","she","do","how","their","if",
  "will","up","other","about","out","many","then","them","these","so",
  "some","her","would","make","like","him","into","time","has","look",
  "two","more","write","go","see","number","no","way","could","people",
  "my","than","first","water","been","called","who","oil","sit","now",
  "find","long","down","day","did","get","come","made","may","part"
];

export const STUDENTS: Student[] = [
  {
    id: 'student-ero',
    name: 'ERO',
    initials: 'ERO',
    reading_level: 'transitional_fluent',
    is_active: true,
  },
  {
    id: 'student-lro',
    name: 'LRO',
    initials: 'LRO',
    reading_level: 'emergent_early',
    is_active: true,
  },
  {
    id: 'student-mro',
    name: 'MRO',
    initials: 'MRO',
    reading_level: 'emergent_early',
    is_active: true,
  },
];

export const SECTION_COLORS: Record<string, string> = {
  phonology: '#f59e0b',      // amber
  sight_words: '#f59e0b',    // amber
  phonics: '#8b5cf6',        // purple
  fluency: '#0ea5e9',        // sky blue
  comprehension: '#10b981',  // emerald
  vocabulary: '#64748b',     // slate
  notes: '#64748b',          // slate
  metadata: '#6366f1',       // indigo
};

export const EMERGENT_EARLY_SECTIONS: SectionType[] = [
  'sight_word_screening',
  'phonics_instruction',
  'fluency_ran_words',
  'fluency_ran_phrases',
  'passage_running_record',
  'vocabulary',
];

export const TRANSITIONAL_FLUENT_SECTIONS: SectionType[] = [
  'phonics_instruction',
  'fluency_ran_words',
  'fluency_ran_phrases',
  'passage_running_record',
  'comprehension',
  'vocabulary',
];

export const READING_LEVEL_LABELS: Record<string, string> = {
  emergent_early: 'Emergent & Early Reader',
  transitional_fluent: 'Transitional & Fluent Reader',
};

export const READING_LEVEL_SHORT: Record<string, string> = {
  emergent_early: 'E/E',
  transitional_fluent: 'T/F',
};
