import { createDefaultState } from '../data/defaults';
import type { Homework, PickLogEntry, PortalState, Student } from '../types';

const STORAGE_KEY = 'burak_turgut_ogretmen_portali_v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function sanitizeHomework(item: unknown, fallbackClass: string): Homework | null {
  if (!isRecord(item)) return null;
  if (typeof item.title !== 'string' || !item.title.trim()) return null;
  if (typeof item.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)) return null;

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `hw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: item.title.trim(),
    subject: typeof item.subject === 'string' && item.subject.trim() ? item.subject.trim() : 'Matematik',
    weekLabel: typeof item.weekLabel === 'string' ? item.weekLabel.trim() : 'Bu Hafta',
    classLabel: typeof item.classLabel === 'string' ? item.classLabel.trim() : fallbackClass,
    description: typeof item.description === 'string' ? item.description.trim() : '',
    dueDate: item.dueDate,
    dueTime: typeof item.dueTime === 'string' && /^\d{2}:\d{2}$/.test(item.dueTime) ? item.dueTime : '20:00',
    durationMinutes:
      typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes) && item.durationMinutes >= 15
        ? Math.min(240, Math.round(item.durationMinutes))
        : 45,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString().slice(0, 10),
  };
}

function sanitizeStudent(item: unknown, index: number): Student | null {
  if (!isRecord(item)) return null;
  if (typeof item.name !== 'string' || !item.name.trim()) return null;

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `stu-${Date.now()}-${index}`,
    number: typeof item.number === 'string' && item.number.trim() ? item.number.trim() : String(101 + index),
    name: item.name.trim(),
    isHandRaised: Boolean(item.isHandRaised),
    isAbsent: Boolean(item.isAbsent),
    spokenCount: typeof item.spokenCount === 'number' && item.spokenCount >= 0 ? Math.floor(item.spokenCount) : 0,
    spokenThisRound: Boolean(item.spokenThisRound),
  };
}

function sanitizeLog(item: unknown): PickLogEntry | null {
  if (!isRecord(item)) return null;
  if (typeof item.studentName !== 'string' || !item.studentName.trim()) return null;
  return {
    id: typeof item.id === 'string' ? item.id : `log-${Date.now()}`,
    studentId: typeof item.studentId === 'string' ? item.studentId : '',
    studentName: item.studentName.trim(),
    studentNumber: typeof item.studentNumber === 'string' ? item.studentNumber : '',
    action: item.action === 'passed' ? 'passed' : 'spoke',
    timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
  };
}

export function validatePortalState(raw: unknown): PortalState | null {
  if (!isRecord(raw)) return null;
  const fallback = createDefaultState();
  const className = typeof raw.className === 'string' && raw.className.trim() ? raw.className.trim() : fallback.className;
  const teacherName =
    typeof raw.teacherName === 'string' && raw.teacherName.trim() ? raw.teacherName.trim() : fallback.teacherName;

  const homeworks = Array.isArray(raw.homeworks)
    ? raw.homeworks.map((h) => sanitizeHomework(h, className)).filter((h): h is Homework => h !== null)
    : fallback.homeworks;

  const students = Array.isArray(raw.students)
    ? raw.students.map((s, i) => sanitizeStudent(s, i)).filter((s): s is Student => s !== null)
    : fallback.students;

  const pickLog = Array.isArray(raw.pickLog)
    ? raw.pickLog.map(sanitizeLog).filter((entry): entry is PickLogEntry => entry !== null).slice(0, 40)
    : [];

  return {
    teacherName,
    className,
    homeworks,
    students,
    pickLog,
  };
}

export function loadPortalState(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    return validatePortalState(parsed) ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function savePortalState(state: PortalState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode restrictions gracefully
  }
}

export function downloadJsonBackup(state: PortalState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `burak-turgut-portal-yedek-${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
