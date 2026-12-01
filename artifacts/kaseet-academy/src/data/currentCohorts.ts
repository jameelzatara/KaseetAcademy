import cohortsData from './cohorts.json';

export type CatalogCohort = {
  id: number;
  course: string;
  mode: 'onsite' | 'live';
  status: 'open' | 'running';
  trainer: string;
  start: string;
  end: string;
  start_ar: string;
  end_ar: string;
  days: string;
  time_24: string | null;
  time_ar: string | null;
  hours: number;
  sessions: number;
  platform: string;
  enrolled: number | null;
  capacity: number;
  remaining: number | null;
  fill: number | null;
  isOpen?: boolean;
  level?: 'advanced';
  track?: 'documentary' | 'dubbing' | 'ivr-ads';
};

type VoiceoverRosterRow = Omit<CatalogCohort, 'course' | 'start_ar' | 'end_ar' | 'remaining' | 'fill'>;

const AR_MONTHS: Record<string, string> = {
  '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل', '05': 'مايو', '06': 'يونيو',
  '07': 'يوليو', '08': 'أغسطس', '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر',
};

function arabicDate(iso: string) {
  const [, month, day] = iso.split('-');
  return `${Number(day)} ${AR_MONTHS[month] ?? ''}`.trim();
}

/**
 * Fallback roster for the page if the live schedule API is briefly unavailable.
 * The API/database remains authoritative once it loads. Never copy the
 * spreadsheet "المتبقي" cell: seats always equal capacity minus enrolled.
 */
function roster(row: VoiceoverRosterRow): CatalogCohort {
  const enrolled = row.enrolled ?? 0;
  const remaining = Math.max(0, row.capacity - enrolled);
  return {
    ...row,
    course: 'voiceover',
    start_ar: arabicDate(row.start),
    end_ar: arabicDate(row.end),
    remaining,
    fill: Math.round((enrolled / Math.max(row.capacity, 1)) * 100),
  };
}

export const voiceoverCohorts: CatalogCohort[] = [
  roster({ id: 500, mode: 'live', status: 'open', trainer: 'رنا العزام', start: '2026-08-22', end: '2026-09-26', days: 'السبت', time_24: null, time_ar: '6:00 مساءً – 8:00 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 12, capacity: 12, isOpen: false }),
  roster({ id: 501, mode: 'live', status: 'running', trainer: 'رنا العزام', start: '2026-07-14', end: '2026-08-18', days: 'الثلاثاء', time_24: '17:00-19:00', time_ar: '5 عصراً – 7 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 12, capacity: 12, isOpen: false }),
  roster({ id: 502, mode: 'live', status: 'running', trainer: 'عمر الدرابكة', start: '2026-07-12', end: '2026-10-17', days: 'السبت', time_24: '18:00-20:00', time_ar: '6:00 مساءً – 8:00 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 12, capacity: 12, isOpen: false }),
  roster({ id: 503, mode: 'live', status: 'running', trainer: 'رنا العزام', start: '2026-07-25', end: '2026-08-30', days: 'الأحد', time_24: '18:00-20:00', time_ar: '6:00 مساءً – 8:00 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 12, capacity: 12, isOpen: false }),
  roster({ id: 136, mode: 'live', status: 'running', trainer: 'رنا العزام', start: '2026-08-07', end: '2026-09-11', days: 'جمعة', time_24: '17:00-19:00', time_ar: '5 عصراً – 7 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 11, capacity: 12, isOpen: false }),
  roster({ id: 138, mode: 'live', status: 'running', trainer: 'عمر الدرابكة', start: '2026-08-17', end: '2026-09-02', days: 'الاثنين والأربعاء', time_24: '18:00-20:00', time_ar: '6 مساءً – 8 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 13, capacity: 13, isOpen: false }),
  roster({ id: 401, mode: 'live', status: 'running', trainer: 'عمر الدرابكة', start: '2026-08-18', end: '2026-09-03', days: 'الثلاثاء والخميس', time_24: '17:00-19:00', time_ar: '5 عصراً – 7 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 13, capacity: 13, isOpen: false }),
  roster({ id: 143, mode: 'live', status: 'open', trainer: 'عمر الدرابكة', start: '2026-08-29', end: '2026-10-03', days: 'السبت', time_24: '12:00-14:00', time_ar: '12:00 ظهراً – 2:00 بعد الظهر', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 1, capacity: 12, isOpen: false }),
  roster({ id: 402, mode: 'live', status: 'open', trainer: 'عمر الدرابكة', start: '2026-09-07', end: '2026-09-23', days: 'الاثنين والأربعاء', time_24: '18:00-20:00', time_ar: '6:00 مساءً – 8:00 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 0, capacity: 13, isOpen: true }),
  roster({ id: 403, mode: 'live', status: 'open', trainer: 'عمر الدرابكة', start: '2026-09-01', end: '2026-10-06', days: 'الثلاثاء', time_24: '18:00-20:00', time_ar: '6:00 مساءً – 8:00 مساءً', hours: 16, sessions: 8, platform: 'Google Meet', enrolled: 2, capacity: 7, isOpen: true, level: 'advanced', track: 'documentary' }),
  roster({ id: 404, mode: 'live', status: 'open', trainer: 'رنا العزام', start: '2026-09-19', end: '2026-10-24', days: 'السبت', time_24: null, time_ar: '6:00 مساءً – 8:00 مساءً', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 0, capacity: 13, isOpen: true }),
  roster({ id: 405, mode: 'live', status: 'open', trainer: 'يسار عبده', start: '2026-09-15', end: '2026-10-12', days: 'السبت', time_24: '12:00-14:00', time_ar: '12:00 ظهراً – 2:00 بعد الظهر', hours: 12, sessions: 6, platform: 'Google Meet', enrolled: 5, capacity: 13, isOpen: true }),
  roster({ id: 135, mode: 'onsite', status: 'running', trainer: 'يسار عبده', start: '2026-08-05', end: '2026-08-31', days: 'الاثنين والأربعاء', time_24: '12:00-14:00', time_ar: '12:00 ظهراً – 2:00 بعد الظهر', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 8, capacity: 8, isOpen: false }),
  roster({ id: 504, mode: 'onsite', status: 'running', trainer: 'يسار عبده', start: '2026-07-12', end: '2026-12-30', days: 'الأحد والأربعاء', time_24: '16:00-18:00', time_ar: '4:00 مساءً – 6:00 مساءً', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 4, capacity: 4, isOpen: false, level: 'advanced', track: 'ivr-ads' }),
  roster({ id: 137, mode: 'onsite', status: 'running', trainer: 'رنا العزام', start: '2026-08-10', end: '2026-09-06', days: 'الاثنين والأربعاء', time_24: null, time_ar: '12:00 ظهراً – 2:00 بعد الظهر', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 10, capacity: 10, isOpen: false }),
  roster({ id: 406, mode: 'onsite', status: 'open', trainer: 'رنا العزام', start: '2026-08-27', end: '2026-09-13', days: 'الأحد والثلاثاء والخميس', time_24: null, time_ar: '12:00 ظهراً – 2:00 بعد الظهر', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 2, capacity: 10, isOpen: true }),
  roster({ id: 407, mode: 'onsite', status: 'open', trainer: 'رنا العزام', start: '2026-08-30', end: '2026-09-23', days: 'الاثنين والأربعاء', time_24: '16:00-18:00', time_ar: '4:00 مساءً – 6:00 مساءً', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 4, capacity: 4, isOpen: true, level: 'advanced', track: 'documentary' }),
  roster({ id: 505, mode: 'onsite', status: 'open', trainer: 'عمر الدرابكة', start: '2026-09-15', end: '2026-10-20', days: 'الثلاثاء', time_24: '16:00-18:00', time_ar: '4:00 مساءً – 6:00 مساءً', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 2, capacity: 7, isOpen: true, level: 'advanced', track: 'dubbing' }),
  roster({ id: 506, mode: 'live', status: 'open', trainer: 'عمر الدرابكة', start: '2026-09-20', end: '2026-10-25', days: 'الأحد', time_24: '18:00-20:00', time_ar: '6:00 مساءً – 8:00 مساءً', hours: 16, sessions: 8, platform: 'Google Meet', enrolled: 2, capacity: 7, isOpen: true, level: 'advanced', track: 'dubbing' }),
  roster({ id: 408, mode: 'onsite', status: 'open', trainer: 'عمر الدرابكة', start: '2026-08-31', end: '2026-09-17', days: 'الأحد والثلاثاء والخميس', time_24: null, time_ar: '6:00 مساءً – 8:00 مساءً', hours: 16, sessions: 8, platform: 'استوديو كاسيت', enrolled: 3, capacity: 10, isOpen: true }),
];

const remainingCohorts = (cohortsData.cohorts as CatalogCohort[])
  .filter((cohort) => cohort.course !== 'voiceover');

export const currentCohorts: CatalogCohort[] = [...remainingCohorts, ...voiceoverCohorts];