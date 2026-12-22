import { Plus } from 'lucide-react';
import type { ViewId } from '../types';

interface HeaderProps {
  teacherName: string;
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  onAddHomework: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'homework', label: 'Ödevler' },
  { id: 'picker', label: 'Söz Hakkı' },
  { id: 'roster', label: 'Sınıf Listesi' },
  { id: 'backup', label: 'Yedekleme' },
];

export function Header({ teacherName, activeView, onSelectView, onAddHomework }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('homework')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
        >
          {teacherName}
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav aria-label="Ana menü" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAddHomework}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ödev Ekle</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip — compact to stay under 15% sticky height */}
      <nav
        aria-label="Mobil menü"
        className="md:hidden border-t border-slate-100 bg-white overflow-x-auto"
      >
        <div className="flex items-center px-4 gap-5 h-11 min-w-max">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative h-full flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-blue-700' : 'text-slate-600'
                }`}
              >
                {item.label}
                {isActive && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-blue-700" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
