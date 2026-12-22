import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Hand,
  RotateCcw,
  Shuffle,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PickLogEntry, PickerMode, Student } from '../types';
import { playSelectChime, playTickSound } from '../utils/sound';

interface SpeakingPickerViewProps {
  classNameLabel: string;
  students: Student[];
  pickLog: PickLogEntry[];
  onToggleHand: (id: string) => void;
  onLowerAllHands: () => void;
  onRandomRaiseHands: (count: number) => void;
  onConfirmSpoke: (studentId: string, lowerHand: boolean) => void;
  onPassStudent: (studentId: string) => void;
  onResetRound: () => void;
  onClearLog: () => void;
  onGoToRoster: () => void;
}

const MODE_OPTIONS: { id: PickerMode; label: string }[] = [
  { id: 'raised', label: 'Parmak Kaldıranlar' },
  { id: 'not-spoken', label: 'Henüz Söz Almayanlar' },
  { id: 'all', label: 'Tüm Sınıf' },
];

export function SpeakingPickerView({
  classNameLabel,
  students,
  pickLog,
  onToggleHand,
  onLowerAllHands,
  onRandomRaiseHands,
  onConfirmSpoke,
  onPassStudent,
  onResetRound,
  onClearLog,
  onGoToRoster,
}: SpeakingPickerViewProps) {
  const [mode, setMode] = useState<PickerMode>('raised');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lowerHandOnSpeak, setLowerHandOnSpeak] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [emptyHint, setEmptyHint] = useState('');

  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const presentStudents = useMemo(
    () => students.filter((s) => !s.isAbsent),
    [students]
  );

  const raisedStudents = useMemo(
    () => presentStudents.filter((s) => s.isHandRaised),
    [presentStudents]
  );

  const spokenThisRoundCount = useMemo(
    () => presentStudents.filter((s) => s.spokenThisRound).length,
    [presentStudents]
  );

  const eligibleStudents = useMemo(() => {
    if (mode === 'raised') return raisedStudents;
    if (mode === 'not-spoken') return presentStudents.filter((s) => !s.spokenThisRound);
    return presentStudents;
  }, [mode, presentStudents, raisedStudents]);

  const activeSpotlightStudent = useMemo(() => {
    const targetId = isSpinning ? highlightedId : selectedId;
    if (!targetId) return null;
    return students.find((s) => s.id === targetId) ?? null;
  }, [isSpinning, highlightedId, selectedId, students]);

  const startRandomPick = (overrideExcludeId?: string) => {
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    let pool = eligibleStudents;
    if (overrideExcludeId && pool.length > 1) {
      pool = pool.filter((s) => s.id !== overrideExcludeId);
    }

    if (pool.length === 0) {
      setEmptyHint(
        mode === 'raised'
          ? 'Şu anda parmak kaldıran öğrenci yok. Sağdaki listeden öğrenci seçip el kaldırabilir veya "Tüm Sınıf" moduna geçebilirsiniz.'
          : mode === 'not-spoken'
          ? 'Bu turda tüm öğrenciler söz aldı. "Turu Sıfırla" ile yeni tur başlatabilirsiniz.'
          : 'Seçim yapılacak derste öğrenci bulunamadı.'
      );
      return;
    }

    setEmptyHint('');
    const winner = pool[Math.floor(Math.random() * pool.length)];

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || pool.length === 1) {
      setHighlightedId(winner.id);
      setSelectedId(winner.id);
      setIsSpinning(false);
      if (soundEnabled) playSelectChime();
      return;
    }

    setIsSpinning(true);
    setSelectedId(null);

    const totalSteps = 14;
    let step = 0;

    const runStep = () => {
      step += 1;
      if (step >= totalSteps) {
        setHighlightedId(winner.id);
        setSelectedId(winner.id);
        setIsSpinning(false);
        spinTimerRef.current = null;
        if (soundEnabled) playSelectChime();
        return;
      }

      const candidate = pool[Math.floor(Math.random() * pool.length)];
      setHighlightedId(candidate.id);
      if (soundEnabled) playTickSound();

      const delay = 55 + Math.round((step / totalSteps) * (step / totalSteps) * 185);
      spinTimerRef.current = window.setTimeout(runStep, delay);
    };

    runStep();
  };

  const handleConfirmSpoke = () => {
    if (!selectedId) return;
    onConfirmSpoke(selectedId, lowerHandOnSpeak);
    setSelectedId(null);
    setHighlightedId(null);
  };

  const handlePassAndRepick = () => {
    if (!selectedId) return;
    const prevId = selectedId;
    onPassStudent(prevId);
    startRandomPick(prevId);
  };

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <section className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-slate-500">
            {classNameLabel} <span aria-hidden="true">·</span>{' '}
            <span className="tabular-nums">{presentStudents.length} öğrenci derste</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Söz Hakkı Seçimi
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Parmak kaldıran öğrencileri sağdaki listeden işaretleyin ve Seç düğmesiyle rastgele bir
            öğrenciye söz hakkı verin.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-pressed={soundEnabled}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetRound();
              setSelectedId(null);
              setHighlightedId(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Turu Sıfırla</span>
          </button>
        </div>
      </div>

      {/* Main Two-Zone Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone: Interactive Selection Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Mode segmented tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {MODE_OPTIONS.map((opt) => {
                const isActive = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMode(opt.id);
                      setEmptyHint('');
                    }}
                    className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <span className="text-sm text-slate-500 tabular-nums whitespace-nowrap">
              Havuz: <strong className="font-semibold text-slate-900">{eligibleStudents.length}</strong> kişi
            </span>
          </div>

          {/* Spotlight Stage */}
          <div
            className={`relative bg-white border rounded-2xl px-6 sm:px-10 py-14 sm:py-16 text-center transition-colors duration-200 ${
              isSpinning
                ? 'border-blue-400'
                : activeSpotlightStudent
                ? 'border-slate-300'
                : 'border-slate-200'
            }`}
          >
            {activeSpotlightStudent ? (
              <div className="space-y-4">
                <p className="font-mono text-sm font-medium text-slate-500 tabular-nums">
                  Okul No {activeSpotlightStudent.number}
                  <span aria-hidden="true"> · </span>
                  {activeSpotlightStudent.spokenCount} kez söz aldı
                </p>

                <h2
                  className={`font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 transition-transform duration-150 ${
                    isSpinning ? 'scale-[0.98] opacity-85' : 'scale-100 opacity-100'
                  }`}
                >
                  {activeSpotlightStudent.name}
                </h2>

                <div className="flex items-center justify-center gap-2 text-sm font-medium pt-1">
                  {activeSpotlightStudent.isHandRaised ? (
                    <span className="inline-flex items-center gap-1.5 text-teal-700">
                      <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Parmak kaldırıyor — söz hakkı verilebilir</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      Şu an parmak kaldırmıyor
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-4">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-slate-400">
                  Öğrenci Seçilmedi
                </p>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  {emptyHint ||
                    'Seç düğmesine bastığınızda belirlediğiniz havuzdan rastgele bir öğrenci öne çıkarılır.'}
                </p>
              </div>
            )}

            {/* Primary Stage Controls */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              {selectedId && !isSpinning ? (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmSpoke}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Söz Hakkı Ver (+1)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePassAndRepick}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pas Geç, Tekrar Seç</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startRandomPick()}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Yeniden Çek</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => startRandomPick()}
                  disabled={isSpinning}
                  className="inline-flex items-center gap-2 px-8 py-3.5 text-base font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isSpinning ? 'Seçiliyor...' : 'Rastgele Seç'}</span>
                </button>
              )}
            </div>

            {activeSpotlightStudent && !isSpinning && (
              <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-500">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={lowerHandOnSpeak}
                    onChange={(e) => setLowerHandOnSpeak(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>Söz hakkı verince elini indir</span>
                </label>
              </div>
            )}
          </div>

          {/* Quiet metrics row below stage */}
          <div className="grid grid-cols-3 gap-6 px-1">
            <div>
              <p className="text-xs font-medium text-slate-500">Parmak Kaldıran</p>
              <p className="mt-1 font-display text-2xl font-bold text-teal-700 tabular-nums">
                {raisedStudents.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Bu Tur Söz Alan</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {spokenThisRoundCount} / {presentStudents.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Toplam Öğrenci</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {students.length}
              </p>
            </div>
          </div>

          {/* Recent Pick Log */}
          {pickLog.length > 0 && (
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Son Seçimler</h3>
                <button
                  type="button"
                  onClick={onClearLog}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Geçmişi Temizle
                </button>
              </div>
              <div className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-xl overflow-hidden">
                {pickLog.slice(0, 6).map((entry) => (
                  <div
                    key={entry.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                        {entry.studentNumber}
                      </span>
                      <span className="font-medium text-slate-900 truncate">
                        {entry.studentName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span
                        className={
                          entry.action === 'spoke'
                            ? 'font-medium text-teal-700'
                            : 'text-slate-500'
                        }
                      >
                        {entry.action === 'spoke' ? 'Söz aldı' : 'Pas geçti'}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {formatTime(entry.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Zone: Clickable Student Pool Deck (5 cols) */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Öğrenci Havuzu
              </h2>
              <p className="text-xs text-slate-500">
                Parmak durumunu değiştirmek için öğrencinin üzerine tıklayın.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToRoster}
              className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              Listeyi Düzenle
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRandomRaiseHands(5)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Rastgele 5 El
            </button>
            <button
              type="button"
              onClick={onLowerAllHands}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Tüm Elleri İndir
            </button>
          </div>

          {students.length === 0 ? (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-xl">
              <p className="text-sm text-slate-600">Henüz sınıf listesinde öğrenci yok.</p>
              <button
                type="button"
                onClick={onGoToRoster}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Öğrenci Ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {students.map((stu) => {
                const isHighlighted = isSpinning
                  ? highlightedId === stu.id
                  : selectedId === stu.id;

                return (
                  <button
                    key={stu.id}
                    type="button"
                    disabled={stu.isAbsent}
                    onClick={() => onToggleHand(stu.id)}
                    aria-pressed={stu.isHandRaised}
                    className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 text-left rounded-lg border transition-all duration-150 ${
                      stu.isAbsent
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-65'
                        : isHighlighted
                        ? 'bg-blue-50 border-blue-600 text-slate-900'
                        : stu.isHandRaised
                        ? 'bg-teal-50/70 border-teal-600/50 text-slate-900 hover:border-teal-700'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        {stu.number}
                      </span>
                      <span className="text-sm font-medium truncate">
                        {stu.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {stu.spokenCount > 0 && (
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          ×{stu.spokenCount}
                        </span>
                      )}
                      {stu.isAbsent ? (
                        <span className="text-[11px] font-medium text-slate-400">Yok</span>
                      ) : stu.isHandRaised ? (
                        <Hand
                          className="w-4 h-4 text-teal-700 shrink-0"
                          aria-label="Parmak kaldırıyor"
                        />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
