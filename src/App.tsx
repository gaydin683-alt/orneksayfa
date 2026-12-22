import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { BackupView } from './components/BackupView';
import { Header } from './components/Header';
import { HomeworkModal } from './components/HomeworkModal';
import { HomeworkView } from './components/HomeworkView';
import { RosterView } from './components/RosterView';
import { SpeakingPickerView } from './components/SpeakingPickerView';
import { createDefaultStudents } from './data/defaults';
import type { Homework, PortalState, Student, ViewId } from './types';
import { loadPortalState, savePortalState } from './utils/storage';

const HASH_TO_VIEW: Record<string, ViewId> = {
  '#odevler': 'homework',
  '#soz-hakki': 'picker',
  '#sinif': 'roster',
  '#yedekleme': 'backup',
};

const VIEW_TO_HASH: Record<ViewId, string> = {
  homework: '#odevler',
  picker: '#soz-hakki',
  roster: '#sinif',
  backup: '#yedekleme',
};

function getInitialView(): ViewId {
  if (typeof window === 'undefined') return 'homework';
  return HASH_TO_VIEW[window.location.hash] ?? 'homework';
}

export default function App() {
  const [state, setState] = useState<PortalState>(() => loadPortalState());
  const [activeView, setActiveView] = useState<ViewId>(getInitialView);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHomework, setEditingHomework] = useState<Homework | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savePortalState(state);
  }, [state]);

  useEffect(() => {
    document.title = `${state.teacherName} · Öğretmen Portalı`;
  }, [state.teacherName]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = HASH_TO_VIEW[window.location.hash];
      if (next) setActiveView(next);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  const selectView = (view: ViewId) => {
    setActiveView(view);
    if (window.location.hash !== VIEW_TO_HASH[view]) {
      window.history.replaceState(null, '', VIEW_TO_HASH[view]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAddHomework = () => {
    setEditingHomework(null);
    setModalOpen(true);
  };

  const handleOpenEditHomework = (hw: Homework) => {
    setEditingHomework(hw);
    setModalOpen(true);
  };

  const handleSaveHomework = (data: Omit<Homework, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        homeworks: prev.homeworks.map((hw) =>
          hw.id === existingId ? { ...hw, ...data } : hw
        ),
      }));
      notify('Ödev güncellendi.');
    } else {
      const newHw: Homework = {
        ...data,
        id: `hw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        homeworks: [newHw, ...prev.homeworks],
      }));
      selectView('homework');
      notify('Yeni ödev eklendi ve Google Takvim bağlantısı hazır.');
    }
  };

  const handleDeleteHomework = (id: string) => {
    setState((prev) => ({
      ...prev,
      homeworks: prev.homeworks.filter((hw) => hw.id !== id),
    }));
    notify('Ödev listeden kaldırıldı.');
  };

  const handleToggleHand = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) =>
        stu.id === studentId && !stu.isAbsent
          ? { ...stu, isHandRaised: !stu.isHandRaised }
          : stu
      ),
    }));
  };

  const handleLowerAllHands = () => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) => ({ ...stu, isHandRaised: false })),
    }));
    notify('Tüm eller indirildi.');
  };

  const handleRandomRaiseHands = (count: number) => {
    setState((prev) => {
      const presentIds = prev.students.filter((s) => !s.isAbsent).map((s) => s.id);
      const shuffled = [...presentIds].sort(() => Math.random() - 0.5);
      const selectedSet = new Set(shuffled.slice(0, Math.min(count, presentIds.length)));
      return {
        ...prev,
        students: prev.students.map((stu) => ({
          ...stu,
          isHandRaised: selectedSet.has(stu.id),
        })),
      };
    });
    notify(`Rastgele ${count} öğrencinin eli kaldırıldı.`);
  };

  const handleConfirmSpoke = (studentId: string, lowerHand: boolean) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      if (!stu) return prev;
      return {
        ...prev,
        students: prev.students.map((item) =>
          item.id === studentId
            ? {
                ...item,
                spokenCount: item.spokenCount + 1,
                spokenThisRound: true,
                isHandRaised: lowerHand ? false : item.isHandRaised,
              }
            : item
        ),
        pickLog: [
          {
            id: `log-${Date.now()}`,
            studentId: stu.id,
            studentName: stu.name,
            studentNumber: stu.number,
            action: 'spoke' as const,
            timestamp: new Date().toISOString(),
          },
          ...prev.pickLog,
        ].slice(0, 40),
      };
    });
  };

  const handlePassStudent = (studentId: string) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      if (!stu) return prev;
      return {
        ...prev,
        pickLog: [
          {
            id: `log-${Date.now()}`,
            studentId: stu.id,
            studentName: stu.name,
            studentNumber: stu.number,
            action: 'passed' as const,
            timestamp: new Date().toISOString(),
          },
          ...prev.pickLog,
        ].slice(0, 40),
      };
    });
  };

  const handleResetRound = () => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) => ({ ...stu, spokenThisRound: false })),
    }));
    notify('Yeni söz hakkı turu başlatıldı.');
  };

  const handleClearLog = () => {
    setState((prev) => ({ ...prev, pickLog: [] }));
  };

  const handleUpdatePortalInfo = (teacherName: string, className: string) => {
    setState((prev) => ({ ...prev, teacherName, className }));
  };

  const handleAddStudent = (name: string, number: string) => {
    const newStu: Student = {
      id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number,
      name,
      isHandRaised: false,
      isAbsent: false,
      spokenCount: 0,
      spokenThisRound: false,
    };
    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStu],
    }));
    notify(`${name} sınıfa eklendi.`);
  };

  const handleBulkAddStudents = (rawText: string): number => {
    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return 0;

    setState((prev) => {
      const additions: Student[] = lines.map((line, index) => {
        const match = line.match(/^(\d{1,6})\s+[-.)]?\s*(.+)$/);
        if (match) {
          return {
            id: `stu-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
            number: match[1],
            name: match[2].trim(),
            isHandRaised: false,
            isAbsent: false,
            spokenCount: 0,
            spokenThisRound: false,
          };
        }
        return {
          id: `stu-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
          number: String(101 + prev.students.length + index),
          name: line,
          isHandRaised: false,
          isAbsent: false,
          spokenCount: 0,
          spokenThisRound: false,
        };
      });
      return {
        ...prev,
        students: [...prev.students, ...additions],
      };
    });

    return lines.length;
  };

  const handleUpdateStudent = (id: string, name: string, number: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) =>
        stu.id === id ? { ...stu, name, number } : stu
      ),
    }));
    notify('Öğrenci bilgisi güncellendi.');
  };

  const handleToggleAbsent = (id: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) =>
        stu.id === id
          ? {
              ...stu,
              isAbsent: !stu.isAbsent,
              isHandRaised: !stu.isAbsent ? false : stu.isHandRaised,
            }
          : stu
      ),
    }));
  };

  const handleDeleteStudent = (id: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((stu) => stu.id !== id),
    }));
    notify('Öğrenci listeden silindi.');
  };

  const handleResetAllCounts = () => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((stu) => ({
        ...stu,
        spokenCount: 0,
        spokenThisRound: false,
      })),
      pickLog: [],
    }));
    notify('Tüm söz hakkı sayaçları sıfırlandı.');
  };

  const handleRestoreDefaults = () => {
    setState((prev) => ({
      ...prev,
      students: createDefaultStudents(),
      pickLog: [],
    }));
    notify('Varsayılan 20 öğrenci listesi yüklendi.');
  };

  const handleImportState = (imported: PortalState) => {
    setState(imported);
    selectView('homework');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900">
      <Header
        teacherName={state.teacherName}
        activeView={activeView}
        onSelectView={selectView}
        onAddHomework={handleOpenAddHomework}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeView === 'homework' && (
          <HomeworkView
            teacherName={state.teacherName}
            classNameLabel={state.className}
            homeworks={state.homeworks}
            onAddHomework={handleOpenAddHomework}
            onEditHomework={handleOpenEditHomework}
            onDeleteHomework={handleDeleteHomework}
            onNotify={notify}
          />
        )}

        {activeView === 'picker' && (
          <SpeakingPickerView
            classNameLabel={state.className}
            students={state.students}
            pickLog={state.pickLog}
            onToggleHand={handleToggleHand}
            onLowerAllHands={handleLowerAllHands}
            onRandomRaiseHands={handleRandomRaiseHands}
            onConfirmSpoke={handleConfirmSpoke}
            onPassStudent={handlePassStudent}
            onResetRound={handleResetRound}
            onClearLog={handleClearLog}
            onGoToRoster={() => selectView('roster')}
          />
        )}

        {activeView === 'roster' && (
          <RosterView
            teacherName={state.teacherName}
            classNameLabel={state.className}
            students={state.students}
            onUpdatePortalInfo={handleUpdatePortalInfo}
            onAddStudent={handleAddStudent}
            onBulkAddStudents={handleBulkAddStudents}
            onUpdateStudent={handleUpdateStudent}
            onToggleAbsent={handleToggleAbsent}
            onDeleteStudent={handleDeleteStudent}
            onResetAllCounts={handleResetAllCounts}
            onRestoreDefaults={handleRestoreDefaults}
            onNotify={notify}
          />
        )}

        {activeView === 'backup' && (
          <BackupView
            state={state}
            onImportState={handleImportState}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {state.teacherName} <span aria-hidden="true">·</span>{' '}
            {state.className}
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => selectView('homework')}
              className="hover:text-slate-900 transition-colors"
            >
              Ödevler
            </button>
            <button
              type="button"
              onClick={() => selectView('picker')}
              className="hover:text-slate-900 transition-colors"
            >
              Söz Hakkı
            </button>
            <button
              type="button"
              onClick={() => selectView('backup')}
              className="hover:text-slate-900 transition-colors"
            >
              GitHub Pages &amp; Yedek
            </button>
          </div>
        </div>
      </footer>

      <HomeworkModal
        isOpen={modalOpen}
        editingHomework={editingHomework}
        defaultClassName={state.className}
        teacherName={state.teacherName}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveHomework}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 max-w-sm px-4 py-3 text-sm font-medium text-white bg-slate-900 rounded-lg shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Bildirimi kapat"
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
