import type { Homework } from '../types';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseLocalDateTime(dueDate: string, dueTime: string): Date {
  const [yearStr, monthStr, dayStr] = dueDate.split('-');
  const [hourStr, minuteStr] = (dueTime || '19:00').split(':');
  const year = Number(yearStr) || new Date().getFullYear();
  const month = (Number(monthStr) || 1) - 1;
  const day = Number(dayStr) || 1;
  const hour = Number(hourStr) || 19;
  const minute = Number(minuteStr) || 0;
  return new Date(year, month, day, hour, minute, 0, 0);
}

function formatCalendarStamp(date: Date): string {
  return (
    `${date.getFullYear()}` +
    `${pad(date.getMonth() + 1)}` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}` +
    `${pad(date.getMinutes())}00`
  );
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

export function buildGoogleCalendarUrl(hw: Homework, teacherName = 'Burak Turgut'): string {
  const start = parseLocalDateTime(hw.dueDate, hw.dueTime);
  const end = new Date(start.getTime() + (hw.durationMinutes || 45) * 60 * 1000);

  const title = `[${hw.subject}] ${hw.title}`;
  const detailsParts = [
    hw.description?.trim(),
    '',
    `Öğretmen: ${teacherName}`,
    hw.classLabel ? `Sınıf: ${hw.classLabel}` : '',
    hw.weekLabel ? `Dönem: ${hw.weekLabel}` : '',
    'Bu etkinlik ödev teslim hatırlatıcısı olarak oluşturulmuştur.',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatCalendarStamp(start)}/${formatCalendarStamp(end)}`,
    details: detailsParts.join('\n').trim(),
    location: hw.classLabel || 'Sınıf',
    ctz: 'Europe/Istanbul',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildIcsEvent(hw: Homework, teacherName: string): string {
  const start = parseLocalDateTime(hw.dueDate, hw.dueTime);
  const end = new Date(start.getTime() + (hw.durationMinutes || 45) * 60 * 1000);
  const now = formatUtcStamp(new Date());
  const summary = escapeIcsText(`[${hw.subject}] ${hw.title}`);
  const description = escapeIcsText(
    `${hw.description}\n\nÖğretmen: ${teacherName}${hw.classLabel ? `\nSınıf: ${hw.classLabel}` : ''}`
  );
  const location = escapeIcsText(hw.classLabel || 'Sınıf');

  return [
    'BEGIN:VEVENT',
    `UID:${hw.id}-${hw.dueDate}@burakturgut.portal`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=Europe/Istanbul:${formatCalendarStamp(start)}`,
    `DTEND;TZID=Europe/Istanbul:${formatCalendarStamp(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:Yarın son teslim: ${summary}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:2 saat kaldı: ${summary}`,
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n');
}

function buildIcsFileContent(homeworks: Homework[], teacherName: string): string {
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Burak Turgut Ogretmen Portali//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Burak Turgut Ödev Takvimi',
    'X-WR-TIMEZONE:Europe/Istanbul',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Istanbul',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0300',
    'TZOFFSETTO:+0300',
    'TZNAME:+03',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const events = homeworks.map((hw) => buildIcsEvent(hw, teacherName));
  return [...header, ...events, 'END:VCALENDAR'].join('\r\n');
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function slugifyFilename(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function downloadHomeworkIcs(hw: Homework, teacherName = 'Burak Turgut'): void {
  const content = buildIcsFileContent([hw], teacherName);
  const filename = `${slugifyFilename(hw.title) || 'odev'}-${hw.dueDate}.ics`;
  triggerDownload(content, filename, 'text/calendar;charset=utf-8');
}

export function downloadAllHomeworkIcs(homeworks: Homework[], teacherName = 'Burak Turgut'): void {
  if (homeworks.length === 0) return;
  const content = buildIcsFileContent(homeworks, teacherName);
  triggerDownload(content, 'burak-turgut-haftalik-odevler.ics', 'text/calendar;charset=utf-8');
}

export function formatTurkishDate(dueDate: string): string {
  const date = parseLocalDateTime(dueDate, '12:00');
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(date);
}

export function formatTurkishShortDate(dueDate: string): string {
  const date = parseLocalDateTime(dueDate, '12:00');
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  }).format(date);
}

export function getRelativeDueInfo(dueDate: string): {
  label: string;
  bucket: 'this-week' | 'next-week' | 'past';
  isUrgent: boolean;
} {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = parseLocalDateTime(dueDate, '00:00').getTime();
  const diffDays = Math.round((target - todayStart) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `${Math.abs(diffDays)} gün geçti`,
      bucket: 'past',
      isUrgent: false,
    };
  }
  if (diffDays === 0) {
    return { label: 'Bugün son gün', bucket: 'this-week', isUrgent: true };
  }
  if (diffDays === 1) {
    return { label: 'Yarın teslim', bucket: 'this-week', isUrgent: true };
  }
  if (diffDays <= 6) {
    return { label: `${diffDays} gün kaldı`, bucket: 'this-week', isUrgent: diffDays <= 2 };
  }
  return { label: `${diffDays} gün kaldı`, bucket: 'next-week', isUrgent: false };
}

export function formatHomeworkShareText(hw: Homework, teacherName = 'Burak Turgut'): string {
  const calUrl = buildGoogleCalendarUrl(hw, teacherName);
  return [
    `${hw.subject} — ${hw.title}`,
    `Son Teslim: ${formatTurkishDate(hw.dueDate)}, saat ${hw.dueTime}`,
    hw.classLabel ? `Sınıf: ${hw.classLabel}` : '',
    hw.description ? `\n${hw.description}` : '',
    `\nGoogle Takvime Ekle (Bildirim için):\n${calUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatAllHomeworksShareText(
  homeworks: Homework[],
  className: string,
  teacherName = 'Burak Turgut'
): string {
  const header = `${teacherName} · ${className} Haftalık Ödev Duyurusu\n${'─'.repeat(32)}`;
  const body = homeworks
    .map((hw, idx) => {
      const calUrl = buildGoogleCalendarUrl(hw, teacherName);
      return [
        `${idx + 1}. [${hw.subject}] ${hw.title}`,
        `   Son Teslim: ${formatTurkishShortDate(hw.dueDate)}, ${hw.dueTime}`,
        hw.description ? `   Not: ${hw.description}` : '',
        `   Takvime Ekle: ${calUrl}`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  return `${header}\n\n${body}`;
}
