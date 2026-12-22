export type ViewId = 'homework' | 'picker' | 'roster' | 'backup';

export type WeekFilter = 'all' | 'this-week' | 'next-week' | 'past';

export type PickerMode = 'raised' | 'not-spoken' | 'all';

export interface Homework {
  id: string;
  title: string;
  subject: string;
  weekLabel: string;
  classLabel: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  durationMinutes: number;
  createdAt: string;
}

export interface Student {
  id: string;
  number: string;
  name: string;
  isHandRaised: boolean;
  isAbsent: boolean;
  spokenCount: number;
  spokenThisRound: boolean;
}

export interface PickLogEntry {
  id: string;
  studentId: string;
  studentName: string;
  studentNumber: string;
  action: 'spoke' | 'passed';
  timestamp: string;
}

export interface PortalState {
  teacherName: string;
  className: string;
  homeworks: Homework[];
  students: Student[];
  pickLog: PickLogEntry[];
}
