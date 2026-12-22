import { useState, type FormEvent } from 'react';
import { Pencil, Plus, RotateCcw, Trash2, UserCheck, UserMinus, X, Check } from 'lucide-react';
import type { Student } from '../types';

interface RosterViewProps {
  teacherName: string;
  classNameLabel: string;
  students: Student[];
  onUpdatePortalInfo: (teacherName: string, className: string) => void;
  onAddStudent: (name: string, number: string) => void;
  onBulkAddStudents: (rawNames: string) => number;
  onUpdateStudent: (id: string, name: string, number: string) => void;
  onToggleAbsent: (id: string) => void;
  onDeleteStudent: (id: string) => void;
  onResetAllCounts: () => void;
  onRestoreDefaults: () => void;
  onNotify: (message: string) => void;
}

export function RosterView({
  teacherName,
  classNameLabel,
  students,
  onUpdatePortalInfo,
  onAddStudent,
  onBulkAddStudents,
  onUpdateStudent,
  onToggleAbsent,
  onDeleteStudent,
  onResetAllCounts,
  onRestoreDefaults,
  onNotify,
}: RosterViewProps) {
  const [editTeacher, setEditTeacher] = useState(teacherName);
  const [editClass, setEditClass] = useState(classNameLabel);

  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [rowName, setRowName] = useState('');
  const [rowNumber, setRowNumber] = useState('');

  const handleSavePortalInfo = (e: FormEvent) => {
    e.preventDefault();
    const t = editTeacher.trim() || 'Burak Turgut';
    const c = editClass.trim() || '8-A Sınıfı';
    onUpdatePortalInfo(t, c);
    onNotify('Portal ve sınıf bilgileri güncellendi.');
  };

  const handleSingleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const nextNum = newNumber.trim() || String(101 + students.length);
    onAddStudent(newName.trim(), nextNum);
    setNewName('');
    setNewNumber('');
  };

  const handleBulkSubmit = (e: FormEvent) => {
    e.preventDefault();
    const added = onBulkAddStudents(bulkText);
    if (added > 0) {
      setBulkText('');
      setShowBulk(false);
      onNotify(`${added} öğrenci sınıf listesine eklendi.`);
    }
  };

  const startEditing = (stu: Student) => {
    setEditingId(stu.id);
    setRowName(stu.name);
    setRowNumber(stu.number);
  };

  const commitEdit = (id: string) => {
    if (!rowName.trim()) return;
    onUpdateStudent(id, rowName.trim(), rowNumber.trim() || '—');
    setEditingId(null);
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-slate-200">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-slate-500">
            {classNameLabel} <span aria-hidden="true">·</span>{' '}
            <span className="tabular-nums">{students.length} kayıtlı öğrenci</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Sınıf Listesi
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Söz hakkı menüsünde yer alan öğrencileri tek tek veya toplu olarak düzenleyin, yoklama
            ve söz alma sayılarını yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetAllCounts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sayaçları Sıfırla</span>
          </button>

          <button
            type="button"
            onClick={onRestoreDefaults}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            Varsayılan 20 Öğrenci
          </button>
        </div>
      </div>

      {/* Portal / Class Metadata Form */}
      <form
        onSubmit={handleSavePortalInfo}
        className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pb-7 border-b border-slate-200"
      >
        <div className="md:col-span-5">
          <label htmlFor="teacher-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            Öğretmen Adı
          </label>
          <input
            id="teacher-name"
            type="text"
            value={editTeacher}
            onChange={(e) => setEditTeacher(e.target.value)}
            className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          />
        </div>
        <div className="md:col-span-5">
          <label htmlFor="class-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            Sınıf / Şube Adı
          </label>
          <input
            id="class-name"
            type="text"
            value={editClass}
            onChange={(e) => setEditClass(e.target.value)}
            className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            Güncelle
          </button>
        </div>
      </form>

      {/* Add Student Controls */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">Öğrenci Ekle</h2>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors"
          >
            {showBulk ? 'Tekli eklemeye dön' : 'Toplu liste yapıştır'}
          </button>
        </div>

        {showBulk ? (
          <form onSubmit={handleBulkSubmit} className="space-y-3 bg-white border border-slate-200 rounded-xl p-5">
            <label htmlFor="bulk-students" className="block text-sm text-slate-600">
              Her satıra bir öğrenci adı yazınız (isteğe bağlı olarak başa okul numarası ekleyebilirsiniz, örn.{' '}
              <span className="font-mono text-xs">121 Deniz Karaca</span>).
            </label>
            <textarea
              id="bulk-students"
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'121 Deniz Karaca\n122 Selin Özer\n123 Furkan Yıldırım'}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Toplu Ekle
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSingleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder={`No (örn. ${101 + students.length})`}
              aria-label="Okul numarası"
              className="sm:col-span-3 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Öğrenci Adı Soyadı"
              aria-label="Öğrenci adı soyadı"
              className="sm:col-span-7 px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ekle</span>
            </button>
          </form>
        )}
      </div>

      {/* Students Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-3 px-4 w-24">No</th>
              <th className="py-3 px-4">Ad Soyad</th>
              <th className="py-3 px-4 w-32">Yoklama</th>
              <th className="py-3 px-4 w-28 text-right">Söz Hakkı</th>
              <th className="py-3 px-4 w-36 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {students.map((stu) => {
              const isEditing = editingId === stu.id;
              return (
                <tr key={stu.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                    {isEditing ? (
                      <input
                        type="text"
                        value={rowNumber}
                        onChange={(e) => setRowNumber(e.target.value)}
                        className="w-16 px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                      />
                    ) : (
                      stu.number
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {isEditing ? (
                      <input
                        type="text"
                        value={rowName}
                        onChange={(e) => setRowName(e.target.value)}
                        className="w-full max-w-xs px-2 py-1 text-sm border border-slate-300 rounded"
                      />
                    ) : (
                      <span className={stu.isAbsent ? 'text-slate-400 line-through' : ''}>
                        {stu.name}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onToggleAbsent(stu.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
                        stu.isAbsent
                          ? 'text-amber-700 hover:text-amber-900'
                          : 'text-teal-700 hover:text-teal-900'
                      }`}
                    >
                      {stu.isAbsent ? (
                        <>
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Gelmedi</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Derste</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                    {stu.spokenCount}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => commitEdit(stu.id)}
                            aria-label="Kaydet"
                            className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-md"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Vazgeç"
                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-md"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditing(stu)}
                            aria-label={`${stu.name} öğrencisini düzenle`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(stu.id)}
                            aria-label={`${stu.name} öğrencisini sil`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
