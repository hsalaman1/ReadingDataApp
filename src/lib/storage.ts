import { Session, SessionSection, LessonPlan } from './types';

const SESSIONS_KEY = 'reading_app_sessions';
const SECTIONS_KEY = 'reading_app_sections';

function getItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setItem(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
}

// Sessions

export function getAllSessions(): Session[] {
  return getItem<Session[]>(SESSIONS_KEY, []);
}

export function getSession(id: string): Session | undefined {
  return getAllSessions().find((s) => s.id === id);
}

export function getSessionsForStudent(studentId: string): Session[] {
  return getAllSessions()
    .filter((s) => s.student_id === studentId)
    .sort((a, b) => b.session_date.localeCompare(a.session_date));
}

export function getLastSessionForStudent(studentId: string): Session | undefined {
  const sessions = getSessionsForStudent(studentId);
  return sessions[0];
}

export function saveSession(session: Session): void {
  const sessions = getAllSessions();
  const idx = sessions.findIndex((s) => s.id === session.id);
  if (idx >= 0) {
    sessions[idx] = session;
  } else {
    sessions.push(session);
  }
  setItem(SESSIONS_KEY, sessions);
}

export function updateSession(id: string, updates: Partial<Session>): void {
  const session = getSession(id);
  if (session) {
    saveSession({ ...session, ...updates });
  }
}

// Session Sections

export function getAllSections(): SessionSection[] {
  return getItem<SessionSection[]>(SECTIONS_KEY, []);
}

export function getSectionsForSession(sessionId: string): SessionSection[] {
  return getAllSections()
    .filter((s) => s.session_id === sessionId)
    .sort((a, b) => a.section_order - b.section_order);
}

export function saveSection(section: SessionSection): void {
  const sections = getAllSections();
  const idx = sections.findIndex((s) => s.id === section.id);
  if (idx >= 0) {
    sections[idx] = section;
  } else {
    sections.push(section);
  }
  setItem(SECTIONS_KEY, sections);
}

export function saveSections(newSections: SessionSection[]): void {
  const sections = getAllSections();
  for (const ns of newSections) {
    const idx = sections.findIndex((s) => s.id === ns.id);
    if (idx >= 0) {
      sections[idx] = ns;
    } else {
      sections.push(ns);
    }
  }
  setItem(SECTIONS_KEY, sections);
}

export function updateSectionData(
  sectionId: string,
  data: Record<string, unknown>
): void {
  const sections = getAllSections();
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx >= 0) {
    sections[idx] = { ...sections[idx], data };
    setItem(SECTIONS_KEY, sections);
  }
}

// Last config for pre-populating setup
export function getLastSessionConfig(
  studentId: string
): SessionSection[] | undefined {
  const lastSession = getLastSessionForStudent(studentId);
  if (!lastSession) return undefined;
  return getSectionsForSession(lastSession.id);
}

// Lesson Plans

const LESSON_PLANS_KEY = 'reading_app_lesson_plans';

export function getAllLessonPlans(): LessonPlan[] {
  return getItem<LessonPlan[]>(LESSON_PLANS_KEY, []);
}

export function getLessonPlan(id: string): LessonPlan | undefined {
  return getAllLessonPlans().find((p) => p.id === id);
}

export function getLessonPlansForStudent(studentId: string): LessonPlan[] {
  return getAllLessonPlans()
    .filter((p) => p.student_id === studentId)
    .sort((a, b) => a.planned_date.localeCompare(b.planned_date));
}

export function getUpcomingPlansForStudent(studentId: string): LessonPlan[] {
  return getLessonPlansForStudent(studentId).filter(
    (p) => p.status === 'planned'
  );
}

export function saveLessonPlan(plan: LessonPlan): void {
  const plans = getAllLessonPlans();
  const idx = plans.findIndex((p) => p.id === plan.id);
  if (idx >= 0) {
    plans[idx] = plan;
  } else {
    plans.push(plan);
  }
  setItem(LESSON_PLANS_KEY, plans);
}

export function updateLessonPlan(id: string, updates: Partial<LessonPlan>): void {
  const plan = getLessonPlan(id);
  if (plan) {
    saveLessonPlan({ ...plan, ...updates });
  }
}

export function deleteLessonPlan(id: string): void {
  const plans = getAllLessonPlans().filter((p) => p.id !== id);
  setItem(LESSON_PLANS_KEY, plans);
}
