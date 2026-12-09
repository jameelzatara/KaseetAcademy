/**
 * مصدر الحقيقة الوحيد لبيانات التواصل — لا تكرار في ملفّات أخرى.
 * تُقرأ في: الفوتر · بطاقة المستشارات · التواصل · الخصوصية · schema
 */
export const CONTACT = {
  name:    'بيركلي للصوتيات المسموعة',
  brand:   'كاسيت أكاديمي',
  tax:     '200189476',
  address: 'شارع باريس، مجمّع حجازي البيّر، شارع عبد الرحيم الحاج محمد 67، عمّان، الأردن',
  email:   'info@kaseet.com',
  phone:   '+962 7 9023 4483',
  whatsapp: {
    yaqoot: '962771052222',
    aya:    '962790234483',
  },
  wa:      '+962 77 105 2222',   // عرض للمستخدم
  hours:   'من 10:00 صباحاً حتى 8:00 مساءً',
  opens:   '10:00',
  closes:  '20:00',
  maps:    'https://maps.app.goo.gl/WmBQBMA6f3nbb6gn7',
} as const;

/** English copy of the text fields in CONTACT (numbers, emails and URLs are shared). */
export const CONTACT_EN = {
  ...CONTACT,
  name:    'Berkeley Audio',
  brand:   'Kaseet Academy',
  address: '67 Abdul Rahim Al-Haj Mohammad St, Hijazi Al-Bayer Complex, Paris Street, Amman, Jordan',
  hours:   '10:00 AM to 8:00 PM',
} as const;

/** Pick the contact block for the current language: contactFor(lang). */
export function contactFor(lang: 'ar' | 'en') {
  return lang === 'en' ? CONTACT_EN : CONTACT;
}
