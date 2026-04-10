export interface Student {
  id: string;
  name: string;
  initials: string;
  reading_level?: 'emergent_early' | 'transitional_fluent';
  is_active: boolean;
}

export interface Session {
  id: string;
  student_id: string;
  session_date: string; // YYYY-MM-DD
  status: 'in_progress' | 'completed';
  session_notes?: string;
  phonology_notes?: string;
  report?: SessionReport;
}

export type SectionType =
  | 'phonics_instruction'
  | 'sight_word_screening'
  | 'sight_word_error_correction'
  | 'fluency_ran_words'
  | 'fluency_ran_phrases'
  | 'passage_running_record'
  | 'comprehension'
  | 'vocabulary';

export interface SessionSection {
  id: string;
  session_id: string;
  section_type: SectionType;
  section_order: number;
  config: Record<string, unknown>;
  data: Record<string, unknown>;
}

export type TrialResult = 'correct' | 'incorrect';

export interface TrialData {
  [word: string]: TrialResult[];
}

export interface PassageRead {
  label: string;
  total_words: number;
  errors: number;
  time_seconds: number;
  wcpm: number;
  accuracy_pct: number;
}

export interface SightWordScreening {
  [word: string]: 'correct' | 'incorrect';
}

export interface SightWordData {
  screening: SightWordScreening;
  workingSet: string[];
  errorTrials: TrialData;
}

export interface PhonicsConfig {
  level: string;
  lesson: string;
  skill: string;
  words: string[];
}

export interface PassageConfig {
  passage_title: string;
  skill: string;
  level: string;
  passage_text?: string;
}

export interface ComprehensionConfig {
  questions: {
    concrete: string;
    inference: string;
    evaluate: string;
  };
}

// Lesson Planning

export interface LessonPlanConfig {
  phonics1_level: string;
  phonics1_lesson: string;
  phonics1_skill: string;
  phonics1_words: string[];
  phonics2_level: string;
  phonics2_lesson: string;
  phonics2_skill: string;
  phonics2_words: string[];
  show_lesson2: boolean;
  passage_title: string;
  passage_skill: string;
  passage_level: string;
  passage_text: string;
  ran_words: string[];
  ran_phrases: string[];
  comprehension_q1: string;
  comprehension_q2: string;
  comprehension_q3: string;
}

export interface LessonPlan {
  id: string;
  student_id: string;
  planned_date: string; // YYYY-MM-DD
  created_at: string;   // YYYY-MM-DD
  updated_at: string;   // YYYY-MM-DD
  status: 'planned' | 'used';
  used_session_id?: string;
  label?: string;
  config: LessonPlanConfig;
}

// Reports

export interface SessionReport {
  generated_at: string;
  student: {
    initials: string;
    reading_level: string;
  };
  session_date: string;
  sections: {
    sight_words?: {
      screened: number;
      correct: number;
      errors: number;
      working_set_size: number;
      error_correction_accuracy: number;
    };
    phonics: {
      lesson: number;
      skill: string;
      level: string;
      accuracy_pct: number;
      correct: number;
      total: number;
    }[];
    passage?: {
      title: string;
      reads: PassageRead[];
      growth_wcpm: number;
      passage_text?: string;
      error_details?: {
        read_label: string;
        error_words: string[];
      }[];
    };
    ran_words?: {
      accuracy_pct: number;
      correct: number;
      total: number;
    };
    ran_phrases?: {
      accuracy_pct: number;
      correct: number;
      total: number;
    };
    comprehension?: {
      responses: Record<string, string>;
    };
  };
  notes?: string;
  phonology_notes?: string;
}
