import { useRef, type ChangeEvent } from 'react';
import { Calendar, Copy, Download, Upload } from 'lucide-react';
import type { PortalState } from '../types';
import { downloadAllHomeworkIcs, formatAllHomeworksShareText } from '../utils/calendar';
import { downloadJsonBackup, validatePortalState } from '../utils/storage';

interface BackupViewProps {
  state: PortalState;
  onImportState: (imported: PortalState) => void;
  onNotify: (message: string) => void;
}

export function BackupView({ state, onImportState, onNotify }: BackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        const validated = validatePortalState(parsed);
        if (!validated) {
          onNotify('Seçilen yedek dosyası geçersiz formatta.');
          return;
        }
        onImportState(validated);
        onNotify('Yedek dosyası başarıyla yüklendi.');
      } catch {
        onNotify('Dosya okunamadı. Lütfen geçerli bir JSON yedek dosyası seçiniz.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleCopyAll = async () => {
    if (state.homeworks.length === 0) {
      onNotify('Kopyalanacak ödev bulunmuyor.');
      return;
    }
    const text = formatAllHomeworksShareText(
      state.homeworks,
      state.className,
      state.teacherName
    );
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Tüm ödevlerin duyuru metni ve takvim bağlantıları kopyalandı.');
    } catch {
      onNotify('Panoya kopyalama desteklenmedi.');
    }
  };

  return (
    <section className="space-y-10">
      <div className="space-y-2 pb-7 border-b border-slate-200 max-w-2xl">
        <p className="text-sm font-medium text-slate-500">
          Veri Yönetimi <span aria-hidden="true">·</span> GitHub Pages Uyumlu
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Yedekleme ve Yayınlama
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Tüm ödev ve öğrenci verileriniz tarayıcınızda güvenle saklanır. İstediğiniz zaman JSON
          olarak yedekleyebilir veya toplu takvim dosyası indirebilirsiniz.
        </p>
      </div>

      {/* Action Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              JSON Yedekleme
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              <span className="font-mono tabular-nums">{state.homeworks.length}</span> ödev ve{' '}
              <span className="font-mono tabular-nums">{state.students.length}</span> öğrenci
              kaydını başka bir cihaza veya tarayıcıya taşımak için kullanın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(state);
                onNotify('JSON yedek dosyası indirildi.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Yedek İndir (.json)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="sr-only"
              id="backup-file-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Yedekten Yükle</span>
            </button>
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Öğrencilerle Paylaşım
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tüm haftalık ödevleri 1 gün ve 2 saat önceden bildirim veren tek bir takvim dosyası
              (.ics) olarak indirin ya da sınıf grubu mesajı kopyalayın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                downloadAllHomeworkIcs(state.homeworks, state.teacherName);
                onNotify('Tüm ödevler için .ics takvim dosyası indirildi.');
              }}
              disabled={state.homeworks.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Toplu Takvim (.ics)</span>
            </button>

            <button
              type="button"
              onClick={handleCopyAll}
              disabled={state.homeworks.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap"
            >
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Duyuru Metni Kopyala</span>
            </button>
          </div>
        </div>
      </div>

      {/* GitHub Pages Deployment Steps */}
      <div className="pt-8 border-t border-slate-200 space-y-5 max-w-3xl">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            GitHub Pages üzerinde çalıştırma
          </h2>
          <p className="text-sm text-slate-600">
            Uygulama göreli dosya yolları (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">base: &apos;./&apos;</code>) ve hash tabanlı gezinme ile hazırlanmıştır.
          </p>
        </div>

        <ol className="space-y-4 text-sm text-slate-700">
          <li className="pb-4 border-b border-slate-100">
            <p className="font-semibold text-slate-900">1. Derleme çıktısını oluşturun</p>
            <p className="mt-1 text-slate-600">
              Proje klasöründe <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">npm run build</code> komutunu çalıştırdığınızda{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">dist/</code> klasöründe yayına hazır{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">index.html</code> ve statik dosyalar üretilir.
            </p>
          </li>
          <li className="pb-4 border-b border-slate-100">
            <p className="font-semibold text-slate-900">2. GitHub deposuna yükleyin</p>
            <p className="mt-1 text-slate-600">
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">dist/</code> klasörünün içindeki tüm dosyaları (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">index.html</code> ve <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">assets/</code>) doğrudan deponuzun ana dizinine yükleyin.
            </p>
          </li>
          <li>
            <p className="font-semibold text-slate-900">3. GitHub Pages özelliğini açın</p>
            <p className="mt-1 text-slate-600">
              Deponuzda <strong className="font-medium text-slate-900">Settings → Pages → Branch: main / (root)</strong> seçip kaydedin. Uygulamanız sunucu veya veritabanı gerektirmeden açılır.
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
