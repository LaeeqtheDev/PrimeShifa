import type { DocType, StaffRole } from '../../convex/staffRules';

type Doc = { name: string; hint: string };
type Words = { roles: Record<StaffRole, string>; docs: Record<DocType, Doc> };

/** What each document is called and how to photograph it, for the people who send them. */
export const DOC_WORDS: Record<'en' | 'ur', Words> = {
  en: {
    roles: { 'icu-nurse': 'ICU nurse', 'registered-nurse': 'Registered nurse', caretaker: 'Patient caretaker', physiotherapist: 'Physiotherapist', technician: 'X-ray / ECG technician' },
    docs: {
      'cnic-front': { name: 'CNIC, front', hint: 'The side with your photo. All four corners must show.' },
      'cnic-back': { name: 'CNIC, back', hint: 'The side with the address.' },
      photo: { name: 'Photo of you', hint: 'Face clearly visible, plain background, no sunglasses.' },
      police: { name: 'Police certificate', hint: 'Your character certificate from the police.' },
      degree: { name: 'Degree or diploma', hint: 'Nursing, physiotherapy or technician diploma.' },
      licence: { name: 'PNMC licence', hint: 'Your nursing council card. The expiry date must be readable.' },
      experience: { name: 'Experience letter', hint: 'From the hospital, with a stamp or signature.' },
      vaccination: { name: 'Vaccination card', hint: 'Hepatitis B, if you have it.' },
      cv: { name: 'CV', hint: 'A photo or PDF of your CV, if you have one.' },
    },
  },
  ur: {
    roles: { 'icu-nurse': 'آئی سی یو نرس', 'registered-nurse': 'رجسٹرڈ نرس', caretaker: 'کیئر ٹیکر', physiotherapist: 'فزیوتھراپسٹ', technician: 'ایکسرے / ای سی جی ٹیکنیشن' },
    docs: {
      'cnic-front': { name: 'شناختی کارڈ، سامنے', hint: 'تصویر والی طرف۔ چاروں کونے نظر آنے چاہییں۔' },
      'cnic-back': { name: 'شناختی کارڈ، پیچھے', hint: 'پتے والی طرف۔' },
      photo: { name: 'آپ کی تصویر', hint: 'چہرہ صاف نظر آئے، سادہ پس منظر، چشمہ نہ ہو۔' },
      police: { name: 'پولیس سرٹیفکیٹ', hint: 'پولیس کا کریکٹر سرٹیفکیٹ۔' },
      degree: { name: 'ڈگری یا ڈپلومہ', hint: 'نرسنگ، فزیوتھراپی یا ٹیکنیشن کا ڈپلومہ۔' },
      licence: { name: 'پی این ایم سی لائسنس', hint: 'نرسنگ کونسل کا کارڈ۔ ختم ہونے کی تاریخ پڑھی جا سکے۔' },
      experience: { name: 'تجربے کا لیٹر', hint: 'ہسپتال کا لیٹر، مہر یا دستخط کے ساتھ۔' },
      vaccination: { name: 'ویکسین کارڈ', hint: 'ہیپاٹائٹس بی، اگر موجود ہو۔' },
      cv: { name: 'سی وی', hint: 'سی وی کی تصویر یا پی ڈی ایف، اگر موجود ہو۔' },
    },
  },
};

/** The usual reasons for sending a document back, in the reader's language. Anything typed by hand is shown as written. */
export const REASONS: { en: string; ur: string }[] = [
  { en: 'Too blurry to read', ur: 'تصویر دھندلی ہے، پڑھی نہیں جا رہی' },
  { en: 'Part of it is cut off', ur: 'تصویر میں کچھ حصہ کٹ گیا ہے' },
  { en: 'It has expired', ur: 'اس کی تاریخ ختم ہو چکی ہے' },
  { en: 'This is the wrong document', ur: 'یہ غلط کاغذ ہے' },
  { en: 'The name does not match', ur: 'نام مختلف ہے' },
];
export const reasonIn = (lang: 'en' | 'ur', reason = '') => REASONS.find((r) => r.en === reason)?.[lang] ?? reason;
