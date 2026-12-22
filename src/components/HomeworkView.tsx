import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Homework, WeekFilter } from '../types';
import {
  buildGoogleCalendarUrl,
  downloadAllHomeworkIcs,
  downloadHomeworkIcs,
  formatAllHomeworksShareText,
  formatHomeworkShareText,
  formatTurkishDate,
  getRelativeDueInfo,
} from '../utils/calendar';

interface HomeworkViewProps {
  teacherName: string;
  classNameLabel: string;
  homeworks: Homework[];
  onAddHomework: () => void;
  onEditHomework: (hw: Homework) => void;
  onDeleteHomework: (id: string) => void;
  onNotify: (message: string) => void;
}

const WEEK_TABS: { id: WeekFilter; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'this-week', label: 'Bu Hafta' },
  { id: 'next-week', label: 'Gelecek Hafta' },
  { id: 'past', label: 'Geçmiş' },
];

export function HomeworkView({
  teacherName,
  classNameLabel,
  homeworks,
  onAddHomework,
  onEditHomework,
  onDeleteHomework,
  onNotify,
}: HomeworkViewProps) {
  const [weekFilter, setWeekFilter] = useState<WeekFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    homeworks.forEach((hw) => set.add(hw.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [homeworks]);

  const counts = useMemo(() => {
    let thisWeek = 0;
    let nextWeek = 0;
    let past = 0;
    homeworks.forEach((hw) => {
      const info = getRelativeDueInfo(hw.dueDate);
      if (info.bucket === 'this-week') thisWeek += 1;
      else if (info.bucket === 'next-week') nextWeek += 1;
      else past += 1;
    });
    return { all: homeworks.length, thisWeek, nextWeek, past };
  }, [homeworks]);

  const filteredHomeworks = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return homeworks
      .filter((hw) => {
        if (weekFilter !== 'all') {
          const info = getRelativeDueInfo(hw.dueDate);
          if (info.bucket !== weekFilter) return false;
        }
        if (subjectFilter !== 'all' && hw.subject !== subjectFilter) return false;
        if (q) {
          const haystack = `${hw.title} ${hw.subject} ${hw.description} ${hw.classLabel}`.toLocaleLowerCase('tr-TR');
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${a.dueDate} ${a.dueTime}`.localeCompare(`${b.dueDate} ${b.dueTime}`));
  }, [homeworks, weekFilter, subjectFilter, searchQuery]);

  const handleCopySingle = async (hw: Homework) => {
    const text = formatHomeworkShareText(hw, teacherName);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(hw.id);
      onNotify('Ödev bilgisi ve Google Takvim bağlantısı kopyalandı.');
      window.setTimeout(() => setCopiedId((prev) => (prev === hw.id ? null : prev)), 2000);
    } catch {
      onNotify('Kopyalama desteklenmedi. Metni elle seçebilirsiniz.');
    }
  };

  const handleCopyWeekList = async () => {
    if (filteredHomeworks.length === 0) return;
    const text = formatAllHomeworksShareText(filteredHomeworks, classNameLabel, teacherName);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Haftalık ödev duyurusu panoya kopyalandı.');
    } catch {
      onNotify('Kopyalama desteklenmedi.');
    }
  };

  return (
    <section className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-slate-500">
            {teacherName} <span aria-hidden="true">·</span> {classNameLabel}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Haftalık Ödev Panosu
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Öğrenciler her ödevin yanındaki Google Takvime Ekle düğmesiyle teslim tarihini kendi
            takvimlerine kaydedip bildirim alabilirler.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyWeekList}
            disabled={filteredHomeworks.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Duyuru Kopyala</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadAllHomeworkIcs(filteredHomeworks, teacherName);
              onNotify('Tüm ödevler tek bir .ics takvim dosyası olarak indirildi.');
            }}
            disabled={filteredHomeworks.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tümünü İndir (.ics)</span>
          </button>
        </div>
      </div>

      {/* Summary strip — clean typographic row, no nested boxes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">Toplam Ödev</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.all}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Bu Hafta</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.thisWeek}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Gelecek Hafta</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.nextWeek}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Geçmiş</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {counts.past}
          </p>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full">
          {WEEK_TABS.map((tab) => {
            const isActive = weekFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWeekFilter(tab.id)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ödev veya konu ara..."
              aria-label="Ödev veya konu ara"
              className="w-full sm:w-64 pl-9 pr-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Derse göre filtrele"
            className="px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          >
            <option value="all">Tüm Dersler</option>
            {availableSubjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Homework list */}
      {filteredHomeworks.length === 0 ? (
        <div className="py-16 px-6 text-center bg-white border border-slate-200 rounded-xl">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Gösterilecek ödev bulunamadı
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            {homeworks.length === 0
              ? 'İlk haftalık ödevinizi ekleyerek öğrencilerin Google Takvim ile takip etmesini sağlayabilirsiniz.'
              : 'Seçili hafta, ders veya arama ölçütlerine uyan ödev yok.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {homeworks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setWeekFilter('all');
                  setSubjectFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Filtreleri Temizle
              </button>
            )}
            <button
              type="button"
              onClick={onAddHomework}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Yeni Ödev Ekle</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredHomeworks.map((hw) => {
            const dueInfo = getRelativeDueInfo(hw.dueDate);
            const gcalUrl = buildGoogleCalendarUrl(hw, teacherName);
            const isCopied = copiedId === hw.id;
            const isConfirmingDelete = confirmDeleteId === hw.id;

            return (
              <article
                key={hw.id}
                className="p-6 sm:p-7 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    {/* Quiet unboxed metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                      <span className="text-slate-800">{hw.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hw.classLabel || classNameLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hw.weekLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          dueInfo.bucket === 'past'
                            ? 'text-slate-400'
                            : dueInfo.isUrgent
                            ? 'text-amber-700 font-semibold'
                            : 'text-teal-700'
                        }
                      >
                        {dueInfo.label}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-slate-900 leading-snug">
                      {hw.title}
                    </h2>

                    {hw.description && (
                      <p className="text-[15px] text-slate-600 leading-relaxed max-w-[70ch]">
                        {hw.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[13px] tabular-nums">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>
                          {formatTurkishDate(hw.dueDate)} · {hw.dueTime}
                        </span>
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        Yaklaşık {hw.durationMinutes} dk
                      </span>
                    </div>
                  </div>

                  {/* Action controls */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                    <a
                      href={gcalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Google Takvime Ekle</span>
                    </a>

                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          downloadHomeworkIcs(hw, teacherName);
                          onNotify(`"${hw.title}" için takvim hatırlatıcısı (.ics) indirildi.`);
                        }}
                        title="iPhone, Android ve Outlook için .ics dosyası indir"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>.ics</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopySingle(hw)}
                        title="Ödev metnini ve takvim bağlantısını kopyala"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{isCopied ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditHomework(hw)}
                        aria-label={`${hw.title} ödevini düzenle`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {isConfirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteHomework(hw.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Sil
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(hw.id)}
                          aria-label={`${hw.title} ödevini sil`}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
