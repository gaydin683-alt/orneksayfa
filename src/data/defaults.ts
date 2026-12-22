import type { Homework, PortalState, Student } from '../types';

export const SUBJECT_OPTIONS = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'İngilizce',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'Din Kültürü',
  'Bilişim Teknolojileri',
  'Görsel Sanatlar',
  'Diğer',
];

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function getMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function createDefaultStudents(): Student[] {
  const names = [
    'Elif Yılmaz',
    'Kerem Demir',
    'Zeynep Kaya',
    'Yusuf Çelik',
    'Ece Arslan',
    'Mert Şahin',
    'Defne Koç',
    'Ömer Aydın',
    'Nisan Yıldız',
    'Arda Özdemir',
    'İrem Aksoy',
    'Caner Polat',
    'Asya Erdoğan',
    'Emir Kılıç',
    'Sude Yalçın',
    'Kaan Güneş',
    'Melis Doğan',
    'Berat Korkmaz',
    'Beren Tekin',
    'Ege Öztürk',
  ];

  // Start with a realistic mix of raised hands so the teacher can try the picker right away
  const initialRaisedIndices = new Set([0, 2, 4, 7, 10, 13, 16, 18]);

  return names.map((name, index) => ({
    id: `stu-${String(index + 1).padStart(2, '0')}`,
    number: String(101 + index),
    name,
    isHandRaised: initialRaisedIndices.has(index),
    isAbsent: false,
    spokenCount: 0,
    spokenThisRound: false,
  }));
}

export function createDefaultHomeworks(): Homework[] {
  const today = new Date();
  const thisMonday = getMonday(today);
  const nextMonday = addDays(thisMonday, 7);

  return [
    {
      id: 'hw-1',
      title: 'Doğrusal Denklemler — Çalışma Kağıdı 4',
      subject: 'Matematik',
      weekLabel: 'Bu Hafta',
      classLabel: '8-A Sınıfı',
      description:
        'Ders defterindeki örnekleri inceleyip 1–16 arası soruları çözüm adımlarıyla birlikte defterinize yazınız. Grafik sorularında cetvel kullanmayı unutmayınız.',
      dueDate: formatIsoDate(addDays(today, 2)),
      dueTime: '20:00',
      durationMinutes: 45,
      createdAt: formatIsoDate(thisMonday),
    },
    {
      id: 'hw-2',
      title: 'Haftalık Problem Çözüm Defteri',
      subject: 'Matematik',
      weekLabel: 'Bu Hafta',
      classLabel: '8-A Sınıfı',
      description:
        'Soru bankası sayfa 84–88 arasındaki yeni nesil problemleri çözünüz. Takıldığınız soruları ders öncesinde yıldızlayıp getiriniz.',
      dueDate: formatIsoDate(addDays(today, 4)),
      dueTime: '19:30',
      durationMinutes: 60,
      createdAt: formatIsoDate(thisMonday),
    },
    {
      id: 'hw-3',
      title: 'Veri Analizi ve Sütun Grafiği Uygulaması',
      subject: 'Fen Bilimleri',
      weekLabel: 'Bu Hafta',
      classLabel: '8-A Sınıfı',
      description:
        'Haftalık hava sıcaklığı değerlerini kaydedip sütun ve çizgi grafiği oluşturunuz. Kısa bir karşılaştırma paragrafı ekleyiniz.',
      dueDate: formatIsoDate(addDays(thisMonday, 4)),
      dueTime: '18:00',
      durationMinutes: 40,
      createdAt: formatIsoDate(thisMonday),
    },
    {
      id: 'hw-4',
      title: 'Okuma Kitabı Bölüm Özeti ve Yorum',
      subject: 'Türkçe',
      weekLabel: 'Gelecek Hafta',
      classLabel: '8-A Sınıfı',
      description:
        'Belirlenen kitabın 4. ve 5. bölümlerini okuyunuz. Ana fikri ve ilginizi çeken 2 alıntıyı en fazla 1 sayfa olarak özetleyiniz.',
      dueDate: formatIsoDate(addDays(nextMonday, 2)),
      dueTime: '20:30',
      durationMinutes: 45,
      createdAt: formatIsoDate(thisMonday),
    },
    {
      id: 'hw-5',
      title: 'Üslü İfadeler Tekrar Testi',
      subject: 'Matematik',
      weekLabel: 'Gelecek Hafta',
      classLabel: '8-A Sınıfı',
      description:
        '1. dönem konularını hatırlamak için dağıtılan 20 soruluk tekrar testini süre tutarak (35 dk) çözünüz.',
      dueDate: formatIsoDate(addDays(nextMonday, 4)),
      dueTime: '19:00',
      durationMinutes: 40,
      createdAt: formatIsoDate(thisMonday),
    },
  ];
}

export function createDefaultState(): PortalState {
  return {
    teacherName: 'Burak Turgut',
    className: '8-A Sınıfı',
    homeworks: createDefaultHomeworks(),
    students: createDefaultStudents(),
    pickLog: [],
  };
}
