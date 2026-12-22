import { useEffect, useState, type FormEvent } from 'react';
import { CalendarPlus, X } from 'lucide-react';
import { SUBJECT_OPTIONS } from '../data/defaults';
import type { Homework } from '../types';
import { buildGoogleCalendarUrl } from '../utils/calendar';

interface HomeworkModalProps {
  isOpen: boolean;
  editingHomework: Homework | null;
  defaultClassName: string;
  teacherName: string;
  onClose: () => void;
  onSave: (data: Omit<Homework, 'id' | 'createdAt'>, existingId?: string) => void;
}

function getSuggestedDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function HomeworkModal({
  isOpen,
  editingHomework,
  defaultClassName,
  teacherName,
  onClose,
  onSave,
}: HomeworkModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Matematik');
  const [weekLabel, setWeekLabel] = useState('Bu Hafta');
  const [classLabel, setClassLabel] = useState(defaultClassName);
  const [dueDate, setDueDate] = useState(getSuggestedDueDate());
  const [dueTime, setDueTime] = useState('20:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingHomework) {
      setTitle(editingHomework.title);
      setSubject(editingHomework.subject);
      setWeekLabel(editingHomework.weekLabel);
      setClassLabel(editingHomework.classLabel || defaultClassName);
      setDueDate(editingHomework.dueDate);
      setDueTime(editingHomework.dueTime);
      setDurationMinutes(editingHomework.durationMinutes || 45);
      setDescription(editingHomework.description);
    } else {
      setTitle('');
      setSubject('Matematik');
      setWeekLabel('Bu Hafta');
      setClassLabel(defaultClassName);
      setDueDate(getSuggestedDueDate());
      setDueTime('20:00');
      setDurationMinutes(45);
      setDescription('');
    }
  }, [isOpen, editingHomework, defaultClassName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const previewUrl = buildGoogleCalendarUrl(
    {
      id: 'preview',
      title: title.trim() || 'Yeni Ödev',
      subject,
      weekLabel,
      classLabel,
      description,
      dueDate,
      dueTime,
      durationMinutes,
      createdAt: '',
    },
    teacherName
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Lütfen ödev başlığını yazınız.');
      return;
    }
    if (!dueDate) {
      setError('Lütfen son teslim tarihini seçiniz.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        subject: subject.trim() || 'Diğer',
        weekLabel: weekLabel.trim() || 'Bu Hafta',
        classLabel: classLabel.trim() || defaultClassName,
        dueDate,
        dueTime: dueTime || '20:00',
        durationMinutes: Math.max(15, Math.min(240, Number(durationMinutes) || 45)),
        description: description.trim(),
      },
      editingHomework?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="homework-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">
          <h2 id="homework-modal-title" className="font-display text-xl font-semibold text-slate-900">
            {editingHomework ? 'Ödevi Düzenle' : 'Yeni Ödev Ekle'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="hw-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              Ödev Başlığı
            </label>
            <input
              id="hw-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Örn. Doğrusal Denklemler — Test 5"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hw-subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                Ders
              </label>
              <select
                id="hw-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hw-class" className="block text-sm font-medium text-slate-700 mb-1.5">
                Sınıf / Şube
              </label>
              <input
                id="hw-class"
                type="text"
                value={classLabel}
                onChange={(e) => setClassLabel(e.target.value)}
                placeholder="Örn. 8-A Sınıfı"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="hw-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                Son Teslim Tarihi
              </label>
              <input
                id="hw-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="hw-time" className="block text-sm font-medium text-slate-700 mb-1.5">
                Hatırlatma Saati
              </label>
              <input
                id="hw-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="hw-week" className="block text-sm font-medium text-slate-700 mb-1.5">
                Hafta Etiketi
              </label>
              <input
                id="hw-week"
                type="text"
                value={weekLabel}
                onChange={(e) => setWeekLabel(e.target.value)}
                placeholder="Bu Hafta"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hw-duration" className="block text-sm font-medium text-slate-700 mb-1.5">
              Tahmini Süre (dakika)
            </label>
            <input
              id="hw-duration"
              type="number"
              min={15}
              max={240}
              step={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-36 px-3.5 py-2 text-sm text-slate-900 font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="hw-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
              Açıklama ve Yönergeler
            </label>
            <textarea
              id="hw-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sayfa numaraları, dikkat edilecek noktalar ve teslim kurallarını yazınız..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Takvim önizlemesini aç</span>
            </a>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {editingHomework ? 'Değişiklikleri Kaydet' : 'Ödevi Yayınla'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
