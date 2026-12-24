import { physioSession, procedureVisit, rupees, shiftRates, tests, type Lang } from './facts';

type Words = {
  name: string;
  /** search result title and description */
  title: string;
  description: string;
  /** the direct answer, readable on its own: this is what an AI assistant quotes */
  answer: string;
  doesHead: string;
  does: string[];
  know: string;
  faqs: [string, string][];
};
export type Service = {
  slug: string;
  /** the value stored on a booking, from convex/shared.ts */
  booking: string;
  group: 'staff' | 'visit' | 'test';
  en: Words;
  ur: Words;
};

/** Photo per service, in public/photos (a "-s" file next to each is the small size). */
export const PHOTO: Record<string, string> = {
  'icu-nurse': 'icu', 'registered-nurse': 'bp', 'patient-caretaker': 'caretaker', 'elder-care': 'elder', 'injections-iv-drip': 'drip', 'wound-dressing': 'wound', 'post-surgery-care': 'recovery',
  physiotherapy: 'physio', 'mother-baby-care': 'baby', 'doctor-home-visit': 'doctor', 'x-ray-at-home': 'xray', 'ecg-holter-at-home': 'talk', 'catheter-ng-tube-care': 'chair',
};
/** One line under the name on the landing page. */
export const LINE: Record<string, Record<Lang, string>> = {
  'registered-nurse': { en: 'Medicines, injections, dressings and daily checks, on your doctor’s orders.', ur: 'دوائیں، انجکشن، پٹی اور روزانہ جانچ، ڈاکٹر کی ہدایت کے مطابق۔' },
  'patient-caretaker': { en: 'Washing, meals, walking and company, so nobody is left alone.', ur: 'نہلانا، کھانا، چلنا اور ساتھ، تاکہ کوئی اکیلا نہ رہے۔' },
  'icu-nurse': { en: 'For a ventilator, oxygen or a tracheostomy.', ur: 'وینٹی لیٹر، آکسیجن یا ٹریکیوسٹومی کے لیے۔' },
  'elder-care': { en: 'Patient, respectful help for your parents.', ur: 'آپ کے والدین کے لیے صبر اور احترام سے مدد۔' },
  physiotherapy: { en: 'After a stroke, surgery or a fracture.', ur: 'فالج، آپریشن یا فریکچر کے بعد۔' },
  'injections-iv-drip': { en: 'One visit from a nurse, with your doctor’s prescription.', ur: 'ڈاکٹر کے نسخے پر نرس کی ایک وزٹ۔' },
  'mother-baby-care': { en: 'A helping hand in the first weeks.', ur: 'پہلے چند ہفتوں میں مدد کا ہاتھ۔' },
  'post-surgery-care': { en: 'Dressings, medicines and safe first steps.', ur: 'پٹی، دوائیں اور محفوظ پہلے قدم۔' },
  'doctor-home-visit': { en: 'For patients who can’t travel to a clinic.', ur: 'ان مریضوں کے لیے جو کلینک نہیں جا سکتے۔' },
  'wound-dressing': { en: 'Clean dressings, and stitches out on time.', ur: 'صاف پٹی، اور وقت پر ٹانکے کھولنا۔' },
  'catheter-ng-tube-care': { en: 'Changed and checked by a nurse at home.', ur: 'گھر پر نرس بدلتی اور چیک کرتی ہے۔' },
};

const askEn = 'The rate depends on the care needed. We confirm it on WhatsApp before the visit.';
const askUr = 'ریٹ ضرورت کے مطابق ہوتا ہے۔ ہم وزٹ سے پہلے واٹس ایپ پر بتا دیتے ہیں۔';

/** The price line for a service, or null when it is quoted per patient. */
export function priceOf(slug: string, lang: Lang): string | null {
  const r = shiftRates.find((x) => x.slug === slug);
  const en = lang === 'en';
  if (r) return en ? `${rupees(r.h12)} for 12 hours, ${rupees(r.h24)} for 24 hours` : `12 گھنٹے ${rupees(r.h12)}، 24 گھنٹے ${rupees(r.h24)}`;
  switch (slug) {
    case 'elder-care':
      return en ? `From ${rupees(2500)} for 12 hours` : `12 گھنٹے ${rupees(2500)} سے`;
    case 'injections-iv-drip':
    case 'catheter-ng-tube-care':
      return slug === 'injections-iv-drip' || en
        ? en ? `${rupees(procedureVisit.from)} to ${rupees(procedureVisit.to)} a visit${slug === 'catheter-ng-tube-care' ? ' for NG tubes' : ''}` : `${rupees(procedureVisit.from)} سے ${rupees(procedureVisit.to)} فی وزٹ`
        : `این جی ٹیوب ${rupees(procedureVisit.from)} سے ${rupees(procedureVisit.to)} فی وزٹ`;
    case 'physiotherapy':
      return en ? `${rupees(physioSession)} a session` : `${rupees(physioSession)} فی سیشن`;
    case 'x-ray-at-home':
      return en ? `From ${rupees(5000)}` : `${rupees(5000)} سے`;
    case 'ecg-holter-at-home':
      return en ? `ECG from ${rupees(5000)}, Holter from ${rupees(25000)}` : `ای سی جی ${rupees(5000)} سے، ہولٹر ${rupees(25000)} سے`;
    case 'ultrasound-at-home':
      return en ? `From ${rupees(16000)}` : `${rupees(16000)} سے`;
    case 'eeg-at-home':
      return en ? `From ${rupees(15000)}` : `${rupees(15000)} سے`;
    default:
      return null;
  }
}
export const priceOnRequest = (lang: Lang) => (lang === 'en' ? askEn : askUr);

export const services: Service[] = [
  {
    slug: 'icu-nurse', booking: 'ICU Nurse', group: 'staff',
    en: {
      name: 'ICU nurse',
      title: 'ICU Nurse at Home in Lahore: Rs. 4,500 for 12 Hours',
      description: 'ICU nurses with critical care and ventilator experience at your home in Lahore. Rs. 4,500 for 12 hours, Rs. 9,000 for 24 hours. Male and female staff.',
      answer: 'An ICU nurse at home in Lahore costs Rs. 4,500 for a 12-hour shift or Rs. 9,000 for 24 hours with Prime Shifa. These nurses have critical care and ventilator experience, and they look after patients who leave hospital but still need close watching.',
      doesHead: 'What the ICU nurse does',
      does: ['Watches breathing, oxygen level, pulse and blood pressure, and writes them down', 'Looks after a patient on a ventilator, oxygen or a tracheostomy tube', 'Suctions the airway and gives tube feeds on time', 'Gives injections, drips and medicines written by your doctor', 'Turns the patient to prevent bed sores'],
      know: 'We provide the nurse. Ask your hospital which machines the patient will need at home, and tell us before discharge day so the nurse can be there when you arrive.',
      faqs: [
        ['Can an ICU nurse start on the day of discharge?', 'Message us as soon as the hospital gives you a date. Send the discharge summary on WhatsApp and we will match a nurse to the patient.'],
        ['Do I need an ICU nurse or a registered nurse?', 'Choose an ICU nurse for a ventilator, a tracheostomy or readings that change quickly. For injections, dressings and routine monitoring, a registered nurse is usually enough. If you are unsure, ask the treating doctor.'],
      ],
    },
    ur: {
      name: 'آئی سی یو نرس',
      title: 'لاہور میں گھر پر آئی سی یو نرس: 12 گھنٹے Rs. 4,500',
      description: 'لاہور میں گھر پر وینٹی لیٹر اور کریٹیکل کیئر کا تجربہ رکھنے والی آئی سی یو نرس۔ 12 گھنٹے Rs. 4,500، 24 گھنٹے Rs. 9,000۔ مرد اور خواتین اسٹاف۔',
      answer: 'پرائم شفا کے ساتھ لاہور میں گھر پر آئی سی یو نرس کا ریٹ 12 گھنٹے کے لیے Rs. 4,500 اور 24 گھنٹے کے لیے Rs. 9,000 ہے۔ یہ نرسیں کریٹیکل کیئر اور وینٹی لیٹر کا تجربہ رکھتی ہیں اور ایسے مریضوں کا خیال رکھتی ہیں جنہیں ہسپتال سے آنے کے بعد بھی مسلسل نگرانی چاہیے۔',
      doesHead: 'آئی سی یو نرس کیا کرتی ہے',
      does: ['سانس، آکسیجن، نبض اور بلڈ پریشر دیکھتی اور لکھتی ہے', 'وینٹی لیٹر، آکسیجن یا ٹریکیوسٹومی والے مریض کو سنبھالتی ہے', 'سانس کی نالی صاف کرتی ہے اور ٹیوب سے وقت پر خوراک دیتی ہے', 'ڈاکٹر کے لکھے ہوئے انجکشن، ڈرپ اور دوائیں دیتی ہے', 'بیڈ سور سے بچانے کے لیے مریض کی کروٹ بدلتی ہے'],
      know: 'ہم نرس فراہم کرتے ہیں۔ ہسپتال سے پوچھ لیں کہ گھر پر کون سی مشینیں درکار ہوں گی، اور ڈسچارج سے پہلے ہمیں بتا دیں تاکہ آپ کے پہنچنے پر نرس موجود ہو۔',
      faqs: [
        ['کیا نرس ڈسچارج والے دن سے آ سکتی ہے؟', 'ہسپتال تاریخ بتائے تو فوراً ہمیں پیغام بھیجیں۔ ڈسچارج سمری واٹس ایپ کر دیں، ہم مریض کے مطابق نرس کا انتظام کریں گے۔'],
        ['آئی سی یو نرس چاہیے یا رجسٹرڈ نرس؟', 'وینٹی لیٹر، ٹریکیوسٹومی یا تیزی سے بدلتی حالت ہو تو آئی سی یو نرس لیں۔ انجکشن، ڈریسنگ اور عام نگرانی کے لیے رجسٹرڈ نرس عموماً کافی ہے۔ یقین نہ ہو تو اپنے ڈاکٹر سے پوچھیں۔'],
      ],
    },
  },
  {
    slug: 'registered-nurse', booking: 'Registered Nurse', group: 'staff',
    en: {
      name: 'Registered nurse',
      title: 'Registered Nurse at Home in Lahore: Rs. 3,500 a Shift',
      description: 'Qualified registered nurses for home care in Lahore. Rs. 3,500 for 12 hours, Rs. 7,000 for 24 hours, Rs. 105,000 a month. Male and female nurses.',
      answer: 'A registered nurse at home in Lahore costs Rs. 3,500 for a 12-hour shift or Rs. 7,000 for 24 hours with Prime Shifa. A month of 12-hour shifts is Rs. 105,000. The nurse gives medicines and injections, checks the patient and follows the doctor’s instructions.',
      doesHead: 'What the nurse does',
      does: ['Gives tablets, injections and drips on the doctor’s schedule', 'Checks blood pressure, sugar, temperature and oxygen level', 'Changes dressings and looks after a catheter or feeding tube', 'Helps with washing, changing and moving safely', 'Tells the family and the doctor when something changes'],
      know: 'Keep the prescription where the nurse can see it. Nurses only give medicines a doctor has written down.',
      faqs: [
        ['Can I ask for a male or a female nurse?', 'Yes. We have both. Tell us when you book.'],
        ['Is there a cheaper monthly rate?', `A month is 30 shifts at the daily rate: Rs. 105,000 for 12 hours a day or Rs. 210,000 for 24 hours a day. We show you the full figure before you decide.`],
      ],
    },
    ur: {
      name: 'رجسٹرڈ نرس',
      title: 'لاہور میں گھر پر رجسٹرڈ نرس: 12 گھنٹے Rs. 3,500',
      description: 'لاہور میں گھر پر تعلیم یافتہ رجسٹرڈ نرس۔ 12 گھنٹے Rs. 3,500، 24 گھنٹے Rs. 7,000، پورا مہینہ Rs. 105,000۔ مرد اور خواتین نرسیں۔',
      answer: 'پرائم شفا کے ساتھ لاہور میں گھر پر رجسٹرڈ نرس کا ریٹ 12 گھنٹے کے لیے Rs. 3,500 اور 24 گھنٹے کے لیے Rs. 7,000 ہے۔ روزانہ 12 گھنٹے کے حساب سے پورا مہینہ Rs. 105,000 بنتا ہے۔ نرس دوائیں اور انجکشن دیتی ہے، مریض کو چیک کرتی ہے اور ڈاکٹر کی ہدایات پر عمل کرتی ہے۔',
      doesHead: 'نرس کیا کرتی ہے',
      does: ['ڈاکٹر کے بتائے وقت پر گولیاں، انجکشن اور ڈرپ دیتی ہے', 'بلڈ پریشر، شوگر، بخار اور آکسیجن چیک کرتی ہے', 'ڈریسنگ بدلتی ہے اور کیتھیٹر یا فیڈنگ ٹیوب کا خیال رکھتی ہے', 'نہلانے، کپڑے بدلنے اور محفوظ طریقے سے اٹھنے بیٹھنے میں مدد کرتی ہے', 'حالت بدلے تو گھر والوں اور ڈاکٹر کو بتاتی ہے'],
      know: 'ڈاکٹر کا نسخہ ایسی جگہ رکھیں جہاں نرس دیکھ سکے۔ نرس صرف ڈاکٹر کی لکھی ہوئی دوا دیتی ہے۔',
      faqs: [
        ['کیا میں مرد یا خاتون نرس کا کہہ سکتا ہوں؟', 'جی ہاں، ہمارے پاس دونوں ہیں۔ بکنگ کے وقت بتا دیں۔'],
        ['کیا ماہانہ ریٹ کم ہوتا ہے؟', 'مہینہ 30 شفٹوں کا ہوتا ہے: روزانہ 12 گھنٹے Rs. 105,000 اور 24 گھنٹے Rs. 210,000۔ فیصلے سے پہلے ہم پوری رقم بتا دیتے ہیں۔'],
      ],
    },
  },
  {
    slug: 'patient-caretaker', booking: 'Patient Caretaker', group: 'staff',
    en: {
      name: 'Patient caretaker',
      title: 'Patient Caretaker at Home in Lahore: Rs. 2,500 a Shift',
      description: 'Male and female caretakers for elderly and disabled patients in Lahore. Rs. 2,500 for 12 hours, Rs. 5,000 for 24 hours, Rs. 75,000 a month.',
      answer: 'A patient caretaker at home in Lahore costs Rs. 2,500 for a 12-hour shift or Rs. 5,000 for 24 hours with Prime Shifa. A month of 12-hour shifts is Rs. 75,000. Caretakers support elderly and disabled patients with everyday needs. They are not nurses and do not give injections.',
      doesHead: 'What the caretaker does',
      does: ['Helps with bathing, toilet, dressing and meals', 'Helps the patient sit, stand, walk and use a wheelchair', 'Reminds the patient to take medicines the family has set out', 'Keeps the bed and room clean and dry', 'Stays with the patient, so nobody is left alone'],
      know: 'If the patient needs injections, a drip, a catheter change or wound care, book a registered nurse, or add a nurse visit to the caretaker’s shift.',
      faqs: [
        ['Can the same caretaker come every day?', 'Tell us when you book that you want one person throughout. We plan the shifts around that and tell you if someone has to change.'],
        ['Do you have male and female caretakers?', 'Yes, both.'],
      ],
    },
    ur: {
      name: 'مریض کا کیئر ٹیکر',
      title: 'لاہور میں گھر پر کیئر ٹیکر: 12 گھنٹے Rs. 2,500',
      description: 'لاہور میں بزرگ اور معذور مریضوں کے لیے مرد اور خواتین کیئر ٹیکر۔ 12 گھنٹے Rs. 2,500، 24 گھنٹے Rs. 5,000، پورا مہینہ Rs. 75,000۔',
      answer: 'پرائم شفا کے ساتھ لاہور میں گھر پر کیئر ٹیکر کا ریٹ 12 گھنٹے کے لیے Rs. 2,500 اور 24 گھنٹے کے لیے Rs. 5,000 ہے۔ روزانہ 12 گھنٹے کے حساب سے پورا مہینہ Rs. 75,000 بنتا ہے۔ کیئر ٹیکر بزرگ اور معذور مریضوں کی روزمرہ ضروریات میں مدد کرتے ہیں۔ وہ نرس نہیں ہوتے اور انجکشن نہیں لگاتے۔',
      doesHead: 'کیئر ٹیکر کیا کرتا ہے',
      does: ['نہانے، واش روم، کپڑے بدلنے اور کھانے میں مدد', 'اٹھنے، بیٹھنے، چلنے اور وہیل چیئر میں مدد', 'گھر والوں کی رکھی ہوئی دوا وقت پر یاد دلانا', 'بستر اور کمرہ صاف اور خشک رکھنا', 'مریض کے پاس رہنا تاکہ وہ اکیلا نہ ہو'],
      know: 'اگر مریض کو انجکشن، ڈرپ، کیتھیٹر یا زخم کی ڈریسنگ چاہیے تو رجسٹرڈ نرس بُک کریں، یا کیئر ٹیکر کے ساتھ نرس کی وزٹ شامل کر لیں۔',
      faqs: [
        ['کیا روز ایک ہی کیئر ٹیکر آ سکتا ہے؟', 'بکنگ کے وقت بتا دیں کہ آپ ایک ہی شخص چاہتے ہیں۔ ہم اسی حساب سے شفٹیں رکھتے ہیں اور تبدیلی کی صورت میں پہلے بتاتے ہیں۔'],
        ['کیا مرد اور خواتین دونوں موجود ہیں؟', 'جی ہاں، دونوں۔'],
      ],
    },
  },
  {
    slug: 'elder-care', booking: 'Elder Care', group: 'staff',
    en: {
      name: 'Elder care',
      title: 'Elder Care at Home in Lahore: from Rs. 2,500 a Shift',
      description: 'Care for elderly parents at home in Lahore: washing, meals, walking, medicines and company. From Rs. 2,500 for 12 hours. Useful for families abroad.',
      answer: 'Elder care at home in Lahore starts at Rs. 2,500 for a 12-hour shift with a Prime Shifa caretaker. If your mother or father also needs injections or regular medical checks, a registered nurse is Rs. 3,500 for 12 hours. Male and female staff are available day and night.',
      doesHead: 'What we help with',
      does: ['Washing, dressing, meals and the toilet, with privacy', 'Walking safely and avoiding falls', 'Medicines on time', 'Blood pressure and sugar checks, when a nurse is booked', 'Company through the day or night'],
      know: 'Living abroad? Book on WhatsApp from any country, and tell us which relative in Lahore should also get our messages.',
      faqs: [
        ['Should I book a caretaker or a nurse for my parent?', 'A caretaker is right for help with daily life. Book a nurse if your parent takes injections, has a wound or catheter, or needs readings checked and written down.'],
        ['Can I book from outside Pakistan?', 'Yes. Message us on WhatsApp with your parent’s address and needs, and give us a contact in Lahore.'],
      ],
    },
    ur: {
      name: 'بزرگوں کی دیکھ بھال',
      title: 'لاہور میں گھر پر بزرگوں کی دیکھ بھال: Rs. 2,500 سے',
      description: 'لاہور میں گھر پر والدین اور بزرگوں کی دیکھ بھال: نہانا، کھانا، چلنا، دوائیں اور ساتھ۔ 12 گھنٹے Rs. 2,500 سے۔ بیرونِ ملک رہنے والوں کے لیے بھی۔',
      answer: 'لاہور میں گھر پر بزرگوں کی دیکھ بھال پرائم شفا کے کیئر ٹیکر کے ساتھ 12 گھنٹے کے لیے Rs. 2,500 سے شروع ہوتی ہے۔ اگر والدہ یا والد کو انجکشن یا باقاعدہ چیک اپ بھی چاہیے تو رجسٹرڈ نرس 12 گھنٹے کے لیے Rs. 3,500 میں ہے۔ مرد اور خواتین اسٹاف دن رات دستیاب ہیں۔',
      doesHead: 'ہم کن کاموں میں مدد کرتے ہیں',
      does: ['نہانا، کپڑے، کھانا اور واش روم، پردے کے ساتھ', 'محفوظ طریقے سے چلنا اور گرنے سے بچاؤ', 'وقت پر دوائیں', 'نرس بُک ہو تو بلڈ پریشر اور شوگر کی جانچ', 'دن یا رات بھر ساتھ'],
      know: 'آپ بیرونِ ملک ہیں؟ کسی بھی ملک سے واٹس ایپ پر بُک کریں، اور بتا دیں کہ لاہور میں کس رشتہ دار کو بھی ہمارے پیغامات ملنے چاہییں۔',
      faqs: [
        ['والدین کے لیے کیئر ٹیکر لیں یا نرس؟', 'روزمرہ کاموں کے لیے کیئر ٹیکر ٹھیک ہے۔ انجکشن، زخم، کیتھیٹر یا باقاعدہ جانچ کی ضرورت ہو تو نرس بُک کریں۔'],
        ['کیا پاکستان سے باہر رہ کر بُک کر سکتے ہیں؟', 'جی ہاں۔ واٹس ایپ پر پتہ اور ضرورت لکھیں اور لاہور میں ایک رابطہ نمبر دیں۔'],
      ],
    },
  },
  {
    slug: 'injections-iv-drip', booking: 'Injections & IV Drip', group: 'visit',
    en: {
      name: 'Injections and IV drips',
      title: 'Injection and IV Drip at Home in Lahore: from Rs. 1,000',
      description: 'A nurse comes to your home in Lahore to give an injection or drip. Rs. 1,000 to Rs. 2,500 a visit, depending on the procedure and your area.',
      answer: 'An injection or IV drip at home in Lahore costs Rs. 1,000 to Rs. 2,500 a visit with Prime Shifa, depending on the procedure and your area. A nurse comes to you, gives the medicine your doctor prescribed and stays while the drip runs.',
      doesHead: 'What happens on the visit',
      does: ['The nurse checks the prescription and the medicine’s expiry date', 'Asks about allergies before starting', 'Uses a new needle and cannula', 'Gives the injection, or sets up and watches the drip', 'Takes the used needles away safely'],
      know: 'You need a doctor’s prescription. Buy the medicine first, or ask us on WhatsApp what to get.',
      faqs: [
        ['Can a nurse give an injection without a prescription?', 'No. Send a photo of the prescription on WhatsApp when you book.'],
        ['Can someone come every day for a course of injections?', 'Yes. Tell us the number of days and the times, and we will plan all the visits together.'],
      ],
    },
    ur: {
      name: 'انجکشن اور ڈرپ',
      title: 'لاہور میں گھر پر انجکشن اور ڈرپ: Rs. 1,000 سے',
      description: 'لاہور میں نرس آپ کے گھر آ کر انجکشن یا ڈرپ لگاتی ہے۔ فی وزٹ Rs. 1,000 سے Rs. 2,500، کام اور علاقے کے مطابق۔',
      answer: 'لاہور میں گھر پر انجکشن یا ڈرپ لگوانے کا ریٹ پرائم شفا کے ساتھ Rs. 1,000 سے Rs. 2,500 فی وزٹ ہے، جو کام اور آپ کے علاقے پر منحصر ہے۔ نرس آپ کے گھر آتی ہے، ڈاکٹر کی لکھی ہوئی دوا لگاتی ہے اور ڈرپ ختم ہونے تک ساتھ رہتی ہے۔',
      doesHead: 'وزٹ میں کیا ہوتا ہے',
      does: ['نرس نسخہ اور دوا کی تاریخ چیک کرتی ہے', 'شروع کرنے سے پہلے الرجی پوچھتی ہے', 'نئی سوئی اور کینولا استعمال کرتی ہے', 'انجکشن لگاتی ہے یا ڈرپ لگا کر نظر رکھتی ہے', 'استعمال شدہ سوئیاں محفوظ طریقے سے لے جاتی ہے'],
      know: 'ڈاکٹر کا نسخہ ضروری ہے۔ دوا پہلے خرید لیں، یا واٹس ایپ پر پوچھ لیں کہ کیا کیا چاہیے۔',
      faqs: [
        ['کیا نسخے کے بغیر انجکشن لگ سکتا ہے؟', 'نہیں۔ بکنگ کے وقت نسخے کی تصویر واٹس ایپ کر دیں۔'],
        ['کیا کورس کے لیے روز نرس آ سکتی ہے؟', 'جی ہاں۔ دنوں کی تعداد اور وقت بتا دیں، ہم ساری وزٹس ایک ساتھ رکھ دیں گے۔'],
      ],
    },
  },
  {
    slug: 'wound-dressing', booking: 'Wound Dressing', group: 'visit',
    en: {
      name: 'Wound dressing and stitch removal',
      title: 'Wound Dressing at Home in Lahore | Stitch Removal',
      description: 'A nurse cleans and dresses wounds at home in Lahore: after surgery, diabetic foot wounds, bed sores and stitch removal. Book on WhatsApp.',
      answer: 'Prime Shifa sends a nurse to your home in Lahore to clean and dress a wound, or to take out stitches on the date your surgeon gave. This helps after an operation, with a diabetic foot wound and with bed sores, when going to a clinic every other day is hard.',
      doesHead: 'What the nurse does',
      does: ['Removes the old dressing gently and cleans the wound', 'Uses sterile gloves and materials', 'Looks for redness, swelling, smell or discharge', 'Puts on the type of dressing your doctor asked for', 'Removes stitches when the surgeon’s date arrives'],
      know: 'See a doctor quickly if there is fever, spreading redness, pus, black skin or strong new pain. Do not wait for the next dressing.',
      faqs: [
        ['How often should a dressing be changed?', 'Follow the schedule your doctor wrote. If you do not have one, ask the surgeon or the clinic that treated the wound.'],
        ['How much does wound dressing cost?', 'It depends on the size of the wound, the materials and your area. Send a photo on WhatsApp and we will tell you the price before the visit.'],
      ],
    },
    ur: {
      name: 'زخم کی ڈریسنگ اور ٹانکے کھلوانا',
      title: 'لاہور میں گھر پر زخم کی ڈریسنگ اور ٹانکے کھلوانا',
      description: 'لاہور میں نرس گھر آ کر زخم صاف کرتی اور پٹی بدلتی ہے: آپریشن کے بعد، شوگر کے زخم، بیڈ سور اور ٹانکے کھولنا۔ واٹس ایپ پر بُک کریں۔',
      answer: 'پرائم شفا لاہور میں آپ کے گھر نرس بھیجتا ہے جو زخم صاف کر کے پٹی کرتی ہے، یا سرجن کی دی ہوئی تاریخ پر ٹانکے کھولتی ہے۔ آپریشن کے بعد، شوگر کے پاؤں کے زخم اور بیڈ سور میں یہ خاص طور پر کام آتا ہے، جب ہر دوسرے دن کلینک جانا مشکل ہو۔',
      doesHead: 'نرس کیا کرتی ہے',
      does: ['پرانی پٹی آرام سے اتار کر زخم صاف کرتی ہے', 'جراثیم سے پاک دستانے اور سامان استعمال کرتی ہے', 'سرخی، سوجن، بدبو یا مواد دیکھتی ہے', 'ڈاکٹر کی بتائی ہوئی قسم کی پٹی کرتی ہے', 'سرجن کی تاریخ پر ٹانکے کھولتی ہے'],
      know: 'بخار، پھیلتی ہوئی سرخی، پیپ، کالی جلد یا اچانک تیز درد ہو تو فوراً ڈاکٹر کو دکھائیں۔ اگلی پٹی کا انتظار نہ کریں۔',
      faqs: [
        ['پٹی کتنے دن بعد بدلنی چاہیے؟', 'ڈاکٹر کے لکھے ہوئے شیڈول پر عمل کریں۔ اگر شیڈول نہیں ہے تو علاج کرنے والے سرجن یا کلینک سے پوچھیں۔'],
        ['ڈریسنگ کا خرچ کتنا ہے؟', 'یہ زخم کے سائز، سامان اور علاقے پر منحصر ہے۔ واٹس ایپ پر تصویر بھیجیں، ہم وزٹ سے پہلے ریٹ بتا دیں گے۔'],
      ],
    },
  },
  {
    slug: 'catheter-ng-tube-care', booking: 'Catheter & NG Tube Care', group: 'visit',
    en: {
      name: 'Catheter and NG tube care',
      title: 'Catheter and NG Tube Care at Home in Lahore',
      description: 'Foley catheter care and NG feeding tube visits at home in Lahore by a nurse. NG tube visits Rs. 1,000 to Rs. 2,500, depending on your area.',
      answer: 'A Prime Shifa nurse can change and look after a Foley urinary catheter or an NG feeding tube at your home in Lahore. An NG tube visit costs Rs. 1,000 to Rs. 2,500, depending on the procedure and your area. We confirm the price for catheter visits on WhatsApp.',
      doesHead: 'What the nurse does',
      does: ['Changes the catheter or tube when your doctor asks for it', 'Cleans around it and checks for infection', 'Checks that the tube is in the right place before feeding', 'Shows the family how to empty the bag and give feeds', 'Writes down when the next change is due'],
      know: 'If a catheter stops draining, or a feeding tube comes out, do not push it back. Call us or go to a hospital.',
      faqs: [
        ['How often is a Foley catheter changed?', 'It depends on the type of catheter and the patient. Your doctor decides the date, and we come on that day.'],
        ['Should I buy the catheter or tube?', 'Send us the size and type written by your doctor and we will tell you what to have ready.'],
      ],
    },
    ur: {
      name: 'کیتھیٹر اور این جی ٹیوب',
      title: 'لاہور میں گھر پر کیتھیٹر اور این جی ٹیوب کی دیکھ بھال',
      description: 'لاہور میں نرس گھر آ کر پیشاب کی نالی (فولی کیتھیٹر) اور این جی فیڈنگ ٹیوب سنبھالتی ہے۔ این جی ٹیوب وزٹ Rs. 1,000 سے Rs. 2,500۔',
      answer: 'پرائم شفا کی نرس لاہور میں آپ کے گھر پیشاب کی نالی (فولی کیتھیٹر) یا این جی فیڈنگ ٹیوب بدل سکتی ہے اور اس کی دیکھ بھال کرتی ہے۔ این جی ٹیوب کی وزٹ Rs. 1,000 سے Rs. 2,500 ہے، کام اور علاقے کے مطابق۔ کیتھیٹر وزٹ کا ریٹ ہم واٹس ایپ پر بتا دیتے ہیں۔',
      doesHead: 'نرس کیا کرتی ہے',
      does: ['ڈاکٹر کے کہنے پر کیتھیٹر یا ٹیوب بدلتی ہے', 'اردگرد کی صفائی کرتی اور انفیکشن دیکھتی ہے', 'خوراک سے پہلے چیک کرتی ہے کہ ٹیوب صحیح جگہ پر ہے', 'گھر والوں کو بیگ خالی کرنا اور خوراک دینا سکھاتی ہے', 'اگلی تبدیلی کی تاریخ لکھ دیتی ہے'],
      know: 'اگر کیتھیٹر سے پیشاب آنا بند ہو جائے یا فیڈنگ ٹیوب نکل آئے تو خود واپس نہ ڈالیں۔ ہمیں کال کریں یا ہسپتال جائیں۔',
      faqs: [
        ['فولی کیتھیٹر کتنے عرصے بعد بدلتا ہے؟', 'یہ کیتھیٹر کی قسم اور مریض پر منحصر ہے۔ تاریخ آپ کا ڈاکٹر طے کرتا ہے، ہم اسی دن آ جاتے ہیں۔'],
        ['کیا کیتھیٹر یا ٹیوب ہمیں خریدنی ہوگی؟', 'ڈاکٹر کا لکھا ہوا سائز اور قسم بھیج دیں، ہم بتا دیں گے کہ کیا تیار رکھنا ہے۔'],
      ],
    },
  },
  {
    slug: 'post-surgery-care', booking: 'Post-Surgery Care', group: 'visit',
    en: {
      name: 'Care after surgery',
      title: 'Post-Surgery Care at Home in Lahore',
      description: 'Nursing after an operation, at home in Lahore: dressings, medicines, drains and safe movement. Registered nurse from Rs. 3,500 for 12 hours.',
      answer: 'After an operation, a Prime Shifa nurse can look after you at home in Lahore: dressings, medicines, drains and getting out of bed safely. A registered nurse is Rs. 3,500 for 12 hours or Rs. 7,000 for 24 hours. Many families book full days first, then single visits for dressings.',
      doesHead: 'What the nurse does',
      does: ['Goes through the discharge papers with the family', 'Gives medicines and injections on time', 'Changes dressings and checks the wound', 'Helps with the first walks, the bathroom and the bed', 'Calls the surgeon’s team if something looks wrong'],
      know: 'Before leaving hospital, ask for the discharge instructions in writing, and the phone number to call at night.',
      faqs: [
        ['How many days of nursing will I need?', 'Your surgeon can best answer that. You can start with a few days and add more; just tell us before the last shift.'],
        ['Can I add physiotherapy?', 'Yes. Physiotherapy at home is Rs. 3,000 a session, with male and female physiotherapists.'],
      ],
    },
    ur: {
      name: 'آپریشن کے بعد دیکھ بھال',
      title: 'لاہور میں گھر پر آپریشن کے بعد نرسنگ',
      description: 'لاہور میں آپریشن کے بعد گھر پر نرسنگ: ڈریسنگ، دوائیں، ڈرین اور محفوظ حرکت۔ رجسٹرڈ نرس 12 گھنٹے Rs. 3,500 سے۔',
      answer: 'آپریشن کے بعد پرائم شفا کی نرس لاہور میں آپ کے گھر دیکھ بھال کرتی ہے: ڈریسنگ، دوائیں، ڈرین اور بستر سے محفوظ طریقے سے اٹھنا۔ رجسٹرڈ نرس 12 گھنٹے کے لیے Rs. 3,500 یا 24 گھنٹے کے لیے Rs. 7,000 ہے۔ بہت سے گھرانے پہلے پورے دن کی نرس لیتے ہیں، پھر صرف ڈریسنگ کی وزٹ۔',
      doesHead: 'نرس کیا کرتی ہے',
      does: ['ڈسچارج کے کاغذات گھر والوں کو سمجھاتی ہے', 'وقت پر دوائیں اور انجکشن دیتی ہے', 'پٹی بدلتی اور زخم دیکھتی ہے', 'پہلے چند قدم، واش روم اور بستر میں مدد کرتی ہے', 'کچھ غلط لگے تو سرجن کی ٹیم کو کال کرتی ہے'],
      know: 'ہسپتال سے نکلنے سے پہلے ہدایات لکھوا لیں، اور رات کو کال کرنے کا نمبر بھی لے لیں۔',
      faqs: [
        ['کتنے دن نرس چاہیے ہوگی؟', 'اس کا بہتر جواب آپ کا سرجن دے سکتا ہے۔ چند دن سے شروع کریں، ضرورت ہو تو آخری شفٹ سے پہلے بتا کر بڑھا لیں۔'],
        ['کیا فزیوتھراپی بھی شامل ہو سکتی ہے؟', 'جی ہاں۔ گھر پر فزیوتھراپی Rs. 3,000 فی سیشن ہے، مرد اور خواتین فزیوتھراپسٹ دونوں ہیں۔'],
      ],
    },
  },
  {
    slug: 'physiotherapy', booking: 'Physiotherapy', group: 'visit',
    en: {
      name: 'Physiotherapy',
      title: 'Physiotherapy at Home in Lahore: Rs. 3,000 a Session',
      description: 'Male and female physiotherapists at your home in Lahore for Rs. 3,000 a session. After stroke, surgery, a fracture or for back and knee pain.',
      answer: 'Physiotherapy at home in Lahore costs Rs. 3,000 a session with Prime Shifa, the same for a male or a female physiotherapist. It suits people recovering from a stroke, an operation or a fracture, and those with back, knee or shoulder pain who find travel hard.',
      doesHead: 'What to expect',
      does: ['The physiotherapist checks strength, movement and pain first', 'Agrees a goal with you, such as climbing the stairs', 'Guides exercises you can do at home', 'Shows the family how to help safely', 'Adjusts the plan as you improve'],
      know: 'Keep X-rays, scans and the doctor’s notes ready for the first session. Monthly plans depend on the number of sessions, so call us for a figure.',
      faqs: [
        ['Can I choose a female physiotherapist?', 'Yes. The fee is the same.'],
        ['Is there a monthly package?', 'Yes, based on how many sessions you need. Call or message us for a plan.'],
      ],
    },
    ur: {
      name: 'فزیوتھراپی',
      title: 'لاہور میں گھر پر فزیوتھراپی: Rs. 3,000 فی سیشن',
      description: 'لاہور میں گھر پر مرد اور خواتین فزیوتھراپسٹ، Rs. 3,000 فی سیشن۔ فالج، آپریشن، فریکچر، کمر اور گھٹنے کے درد کے لیے۔',
      answer: 'لاہور میں گھر پر فزیوتھراپی پرائم شفا کے ساتھ Rs. 3,000 فی سیشن ہے، مرد یا خاتون فزیوتھراپسٹ دونوں کے لیے ایک ہی فیس۔ یہ فالج، آپریشن یا فریکچر کے بعد، اور کمر، گھٹنے یا کندھے کے درد میں ان لوگوں کے لیے ہے جنہیں سفر مشکل لگتا ہے۔',
      doesHead: 'سیشن میں کیا ہوتا ہے',
      does: ['فزیوتھراپسٹ پہلے طاقت، حرکت اور درد دیکھتا ہے', 'آپ کے ساتھ ایک ہدف طے کرتا ہے، جیسے سیڑھیاں چڑھنا', 'گھر پر کرنے والی ورزشیں سکھاتا ہے', 'گھر والوں کو محفوظ مدد کا طریقہ بتاتا ہے', 'بہتری کے ساتھ پلان بدلتا ہے'],
      know: 'پہلے سیشن کے لیے ایکسرے، اسکین اور ڈاکٹر کے کاغذات تیار رکھیں۔ ماہانہ پلان سیشنز کی تعداد پر ہوتا ہے، رقم کے لیے ہمیں کال کریں۔',
      faqs: [
        ['کیا خاتون فزیوتھراپسٹ مل سکتی ہے؟', 'جی ہاں، فیس ایک ہی ہے۔'],
        ['کیا ماہانہ پیکج ہے؟', 'جی ہاں، سیشنز کی تعداد کے مطابق۔ پلان کے لیے کال یا پیغام کریں۔'],
      ],
    },
  },
  {
    slug: 'mother-baby-care', booking: 'Mother & Baby Care', group: 'visit',
    en: {
      name: 'Mother and baby care',
      title: 'Mother and Baby Care at Home in Lahore | Babysitter',
      description: 'Help for new mothers and newborns at home in Lahore, and babysitters. Female staff available day and night. Ask for a rate on WhatsApp.',
      answer: 'Prime Shifa sends female staff to homes in Lahore to help a mother and her newborn in the first weeks, including after a C-section. Babysitters are available too. Tell us the baby’s age, the hours you need and your area, and we will send the rate on WhatsApp.',
      doesHead: 'What we help with',
      does: ['Bathing, changing and settling the baby', 'Help with feeding routines', 'Care of a C-section wound, when a nurse is booked', 'Time for the mother to sleep and eat', 'Babysitting for older babies'],
      know: 'Take a newborn to a doctor straight away for fever, trouble breathing, refusing feeds or unusual sleepiness.',
      faqs: [
        ['Is the staff female?', 'Yes, for mother and baby care we send female staff.'],
        ['Can someone stay overnight?', 'Yes. Ask for a night shift or 24 hours when you message us.'],
      ],
    },
    ur: {
      name: 'ماں اور بچے کی دیکھ بھال',
      title: 'لاہور میں گھر پر ماں اور بچے کی دیکھ بھال، بے بی سٹر',
      description: 'لاہور میں نئی ماؤں اور نومولود بچوں کے لیے گھر پر مدد، اور بے بی سٹر۔ خواتین اسٹاف دن رات دستیاب۔ ریٹ واٹس ایپ پر پوچھیں۔',
      answer: 'پرائم شفا لاہور کے گھروں میں خواتین اسٹاف بھیجتا ہے جو پیدائش کے بعد پہلے ہفتوں میں ماں اور بچے کا خیال رکھتی ہیں، سی سیکشن کے بعد بھی۔ بے بی سٹر بھی دستیاب ہیں۔ بچے کی عمر، اوقات اور اپنا علاقہ بتا دیں، ہم واٹس ایپ پر ریٹ بھیج دیں گے۔',
      doesHead: 'ہم کن کاموں میں مدد کرتے ہیں',
      does: ['بچے کو نہلانا، کپڑے بدلنا اور سلانا', 'دودھ پلانے کے معمول میں مدد', 'نرس بُک ہو تو سی سیکشن کے زخم کی دیکھ بھال', 'ماں کے سونے اور کھانے کا وقت', 'بڑے بچوں کے لیے بے بی سٹنگ'],
      know: 'نومولود کو بخار، سانس میں دقت، دودھ نہ پینا یا غیر معمولی سستی ہو تو فوراً ڈاکٹر کے پاس لے جائیں۔',
      faqs: [
        ['کیا اسٹاف خاتون ہوتی ہے؟', 'جی ہاں، ماں اور بچے کے لیے ہم خواتین اسٹاف بھیجتے ہیں۔'],
        ['کیا کوئی رات بھر رک سکتا ہے؟', 'جی ہاں۔ پیغام میں رات کی شفٹ یا 24 گھنٹے کا لکھ دیں۔'],
      ],
    },
  },
  {
    slug: 'doctor-home-visit', booking: 'Doctor Home Visit', group: 'visit',
    en: {
      name: 'Doctor home visit',
      title: 'Doctor Home Visit in Lahore, by Appointment',
      description: 'A doctor or consultant visits the patient at home in Lahore, by appointment. For patients who cannot travel to a clinic. Book on WhatsApp.',
      answer: 'Prime Shifa arranges doctor and consultant visits at home in Lahore, by appointment. It suits patients who are bedridden, very old or too weak to travel. Tell us the problem and your area on WhatsApp, and we will confirm which doctor is free, when, and the fee.',
      doesHead: 'Before the doctor comes',
      does: ['Write down the main problem and when it started', 'List all medicines with their doses', 'Keep old reports, scans and prescriptions together', 'Note any allergies', 'Have someone who knows the patient at home'],
      know: 'This is not for emergencies. For chest pain, trouble breathing, heavy bleeding or a sudden collapse, call 1122.',
      faqs: [
        ['How soon can a doctor come?', 'It depends on which doctor you need and your area. Message us and we will tell you the first available time.'],
        ['Can the doctor order tests at home?', 'Yes. We also do X-ray, ECG, ultrasound and other tests at home, subject to area and schedule.'],
      ],
    },
    ur: {
      name: 'ڈاکٹر کی گھر پر وزٹ',
      title: 'لاہور میں ڈاکٹر کی گھر پر وزٹ، وقت لے کر',
      description: 'لاہور میں ڈاکٹر یا کنسلٹنٹ گھر آ کر مریض کو دیکھتا ہے، پہلے سے وقت لے کر۔ ان مریضوں کے لیے جو کلینک نہیں جا سکتے۔ واٹس ایپ پر بُک کریں۔',
      answer: 'پرائم شفا لاہور میں ڈاکٹر اور کنسلٹنٹ کی گھر پر وزٹ کا انتظام کرتا ہے، پہلے سے وقت لے کر۔ یہ ان مریضوں کے لیے ہے جو بستر پر ہیں، بہت بزرگ ہیں یا سفر نہیں کر سکتے۔ واٹس ایپ پر مسئلہ اور علاقہ بتائیں، ہم بتا دیں گے کہ کون سا ڈاکٹر کب دستیاب ہے اور فیس کتنی ہے۔',
      doesHead: 'ڈاکٹر کے آنے سے پہلے',
      does: ['اصل مسئلہ اور اس کی شروعات لکھ لیں', 'تمام دوائیں اور ان کی مقدار لکھ لیں', 'پرانی رپورٹس، اسکین اور نسخے ایک جگہ رکھیں', 'الرجی ہو تو نوٹ کر لیں', 'مریض کو جاننے والا کوئی فرد گھر پر ہو'],
      know: 'یہ ایمرجنسی کے لیے نہیں۔ سینے میں درد، سانس کی تکلیف، زیادہ خون یا اچانک بے ہوشی میں 1122 پر کال کریں۔',
      faqs: [
        ['ڈاکٹر کتنی جلدی آ سکتا ہے؟', 'یہ ڈاکٹر اور آپ کے علاقے پر منحصر ہے۔ پیغام کریں، ہم پہلا دستیاب وقت بتا دیں گے۔'],
        ['کیا ٹیسٹ بھی گھر پر ہو سکتے ہیں؟', 'جی ہاں۔ ایکسرے، ای سی جی، الٹراساؤنڈ اور دوسرے ٹیسٹ علاقے اور وقت کے مطابق گھر پر ہوتے ہیں۔'],
      ],
    },
  },
  {
    slug: 'x-ray-at-home', booking: 'Digital X-Ray', group: 'test',
    en: {
      name: 'X-ray at home',
      title: 'X-Ray at Home in Lahore: from Rs. 5,000',
      description: 'Digital X-ray at your home in Lahore from Rs. 5,000, for patients who cannot travel. Availability depends on your area and the schedule.',
      answer: 'A digital X-ray at home in Lahore starts at Rs. 5,000 with Prime Shifa. The technician brings a portable machine to the patient’s bed, which helps after a fall or when a patient cannot be moved. Availability depends on your area and the day’s schedule, so message us first.',
      doesHead: 'What to have ready',
      does: ['The doctor’s request showing which part to X-ray', 'Space beside the bed for the machine', 'A power socket nearby', 'Metal, such as jewellery, taken off that part of the body', 'Children and pregnant women out of the room'],
      know: 'Tell us before booking if the patient is or may be pregnant.',
      faqs: [
        ['Which areas do you cover for X-ray?', 'It changes with the schedule. Send your area on WhatsApp and we will tell you the next available time.'],
        ['What does “from Rs. 5,000” mean?', 'Rs. 5,000 is the starting price. The final charge depends on the X-ray needed and your location, and we confirm it before coming.'],
      ],
    },
    ur: {
      name: 'گھر پر ایکسرے',
      title: 'لاہور میں گھر پر ایکسرے: Rs. 5,000 سے',
      description: 'لاہور میں گھر پر ڈیجیٹل ایکسرے Rs. 5,000 سے، ان مریضوں کے لیے جو سفر نہیں کر سکتے۔ دستیابی علاقے اور وقت پر منحصر ہے۔',
      answer: 'لاہور میں گھر پر ڈیجیٹل ایکسرے پرائم شفا کے ساتھ Rs. 5,000 سے شروع ہوتا ہے۔ ٹیکنیشن پورٹیبل مشین مریض کے بستر تک لاتا ہے، جو گرنے کے بعد یا مریض کو ہلانا مشکل ہو تو کام آتا ہے۔ دستیابی آپ کے علاقے اور اس دن کے شیڈول پر ہے، اس لیے پہلے پیغام کریں۔',
      doesHead: 'کیا تیار رکھیں',
      does: ['ڈاکٹر کی پرچی جس پر جسم کا حصہ لکھا ہو', 'بستر کے ساتھ مشین کی جگہ', 'قریب بجلی کا ساکٹ', 'اس حصے سے زیور اور دھات اتار دیں', 'بچے اور حاملہ خواتین کمرے سے باہر رہیں'],
      know: 'اگر مریضہ حاملہ ہے یا ہو سکتی ہے تو بکنگ سے پہلے ضرور بتائیں۔',
      faqs: [
        ['ایکسرے کن علاقوں میں ہوتا ہے؟', 'یہ شیڈول کے ساتھ بدلتا ہے۔ واٹس ایپ پر علاقہ بھیجیں، ہم اگلا دستیاب وقت بتا دیں گے۔'],
        ['”Rs. 5,000 سے“ کا کیا مطلب ہے؟', 'Rs. 5,000 ابتدائی ریٹ ہے۔ حتمی رقم ایکسرے کی قسم اور جگہ پر ہے، اور ہم آنے سے پہلے بتا دیتے ہیں۔'],
      ],
    },
  },
  {
    slug: 'ecg-holter-at-home', booking: 'ECG', group: 'test',
    en: {
      name: 'ECG and Holter at home',
      title: 'ECG at Home in Lahore from Rs. 5,000 | Holter Monitor',
      description: 'ECG at home in Lahore from Rs. 5,000 and Holter monitoring from Rs. 25,000. The Holter needs an appointment with a specialist.',
      answer: 'An ECG at home in Lahore starts at Rs. 5,000 with Prime Shifa, and Holter monitoring starts at Rs. 25,000. An ECG records the heart for a few moments while the patient lies still. A Holter is a small recorder worn for a longer time during normal life, and needs an appointment first.',
      doesHead: 'How each test works',
      does: ['ECG: stickers on the chest, arms and legs, no pain', 'ECG: the patient lies still during the recording', 'Holter: a small device is worn under clothes', 'Holter: the patient notes when symptoms happen', 'Your doctor reads the result and decides what is next'],
      know: 'Chest pain, fainting or trouble breathing is an emergency. Call 1122. Do not wait for a home ECG.',
      faqs: [
        ['Which one do I need, an ECG or a Holter?', 'Your doctor decides. A Holter is often asked for when a problem comes and goes and a short ECG may miss it.'],
        ['Can the patient bathe with a Holter on?', 'The device must stay dry. The person who fits it will explain what to do.'],
      ],
    },
    ur: {
      name: 'گھر پر ای سی جی اور ہولٹر',
      title: 'لاہور میں گھر پر ای سی جی Rs. 5,000 سے، ہولٹر مانیٹر',
      description: 'لاہور میں گھر پر ای سی جی Rs. 5,000 سے اور ہولٹر مانیٹرنگ Rs. 25,000 سے۔ ہولٹر کے لیے پہلے وقت لینا ضروری ہے۔',
      answer: 'لاہور میں گھر پر ای سی جی پرائم شفا کے ساتھ Rs. 5,000 سے اور ہولٹر مانیٹرنگ Rs. 25,000 سے شروع ہوتی ہے۔ ای سی جی چند لمحوں کے لیے دل کی دھڑکن ریکارڈ کرتی ہے جب مریض لیٹا ہو۔ ہولٹر ایک چھوٹا آلہ ہے جو روزمرہ کاموں کے دوران زیادہ دیر پہنا جاتا ہے، اور اس کے لیے پہلے وقت لینا ہوتا ہے۔',
      doesHead: 'ٹیسٹ کیسے ہوتا ہے',
      does: ['ای سی جی: سینے، بازو اور ٹانگوں پر اسٹیکر، درد نہیں ہوتا', 'ای سی جی: ریکارڈنگ کے دوران مریض سیدھا لیٹتا ہے', 'ہولٹر: چھوٹا آلہ کپڑوں کے نیچے پہنا جاتا ہے', 'ہولٹر: تکلیف کا وقت مریض لکھ لیتا ہے', 'نتیجہ آپ کا ڈاکٹر دیکھ کر اگلا قدم بتاتا ہے'],
      know: 'سینے میں درد، بے ہوشی یا سانس کی تکلیف ایمرجنسی ہے۔ 1122 پر کال کریں، گھر پر ای سی جی کا انتظار نہ کریں۔',
      faqs: [
        ['ای سی جی کروائیں یا ہولٹر؟', 'یہ ڈاکٹر طے کرتا ہے۔ ہولٹر عموماً تب لکھا جاتا ہے جب مسئلہ کبھی ہو اور کبھی نہ ہو۔'],
        ['کیا ہولٹر کے ساتھ نہا سکتے ہیں؟', 'آلہ خشک رہنا چاہیے۔ لگانے والا آپ کو طریقہ بتا دے گا۔'],
      ],
    },
  },
  {
    slug: 'ultrasound-at-home', booking: 'Ultrasound', group: 'test',
    en: {
      name: 'Ultrasound, Doppler and echo at home',
      title: 'Ultrasound at Home in Lahore: from Rs. 16,000 | Echo',
      description: 'Ultrasound of the abdomen and pelvis at home in Lahore from Rs. 16,000. Doppler and echocardiography from Rs. 20,000. By specialist appointment.',
      answer: 'An ultrasound of the abdomen and pelvis at home in Lahore starts at Rs. 16,000 with Prime Shifa. Doppler ultrasound and echocardiography each start at Rs. 20,000. A specialist does the scan at the bedside, so all three need an appointment.',
      doesHead: 'Which scan is which',
      does: ['Abdomen and pelvis: liver, kidneys, gall bladder, bladder and womb', 'Doppler: blood flow, for example a suspected clot in the leg', 'Echocardiography: the heart’s chambers, valves and pumping', 'All three use sound waves, not X-rays', 'Your doctor chooses the scan and reads the report with you'],
      know: 'Some abdominal scans need an empty stomach or a full bladder. We will tell you how to prepare when we confirm the time.',
      faqs: [
        ['Why does a home ultrasound need an appointment?', 'A specialist has to be free to travel with the machine. Send your area and the doctor’s request and we will offer a time.'],
        ['Is ultrasound safe in pregnancy?', 'Ultrasound does not use radiation and is widely used in pregnancy. Have it when your doctor asks for it.'],
      ],
    },
    ur: {
      name: 'گھر پر الٹراساؤنڈ، ڈوپلر اور ایکو',
      title: 'لاہور میں گھر پر الٹراساؤنڈ: Rs. 16,000 سے، ایکو',
      description: 'لاہور میں گھر پر پیٹ اور پیلوس کا الٹراساؤنڈ Rs. 16,000 سے۔ ڈوپلر اور ایکو Rs. 20,000 سے۔ اسپیشلسٹ سے وقت لے کر۔',
      answer: 'لاہور میں گھر پر پیٹ اور پیلوس کا الٹراساؤنڈ پرائم شفا کے ساتھ Rs. 16,000 سے شروع ہوتا ہے۔ ڈوپلر اور ایکو کارڈیوگرافی دونوں Rs. 20,000 سے ہیں۔ اسپیشلسٹ بستر کے پاس اسکین کرتا ہے، اس لیے تینوں کے لیے پہلے وقت لینا ہوتا ہے۔',
      doesHead: 'کون سا اسکین کس لیے ہے',
      does: ['پیٹ اور پیلوس: جگر، گردے، پتہ، مثانہ اور بچہ دانی', 'ڈوپلر: خون کا بہاؤ، مثلاً ٹانگ میں کلاٹ کا شبہ', 'ایکو: دل کے خانے، والو اور پمپنگ', 'تینوں میں آواز کی لہریں استعمال ہوتی ہیں، ایکسرے نہیں', 'اسکین ڈاکٹر چنتا ہے اور رپورٹ سمجھاتا ہے'],
      know: 'پیٹ کے کچھ اسکین خالی پیٹ یا بھرے مثانے کے ساتھ ہوتے ہیں۔ وقت طے کرتے ہوئے ہم تیاری بتا دیں گے۔',
      faqs: [
        ['گھر پر الٹراساؤنڈ کے لیے پہلے وقت کیوں؟', 'اسپیشلسٹ کو مشین کے ساتھ آنا ہوتا ہے۔ علاقہ اور ڈاکٹر کی پرچی بھیجیں، ہم وقت دے دیں گے۔'],
        ['کیا حمل میں الٹراساؤنڈ محفوظ ہے؟', 'الٹراساؤنڈ میں تابکاری نہیں ہوتی اور حمل میں عام استعمال ہوتا ہے۔ ڈاکٹر کے کہنے پر کروائیں۔'],
      ],
    },
  },
  {
    slug: 'eeg-at-home', booking: 'EEG', group: 'test',
    en: {
      name: 'EEG at home',
      title: 'EEG at Home in Lahore: from Rs. 15,000',
      description: 'EEG brain test at home in Lahore from Rs. 15,000, by appointment with a specialist. For patients who find a hospital visit hard.',
      answer: 'An EEG at home in Lahore starts at Rs. 15,000 with Prime Shifa, by appointment with a specialist. An EEG records the brain’s electrical activity through small sensors on the scalp. Doctors often ask for it after seizures or unexplained blackouts.',
      doesHead: 'How to prepare',
      does: ['Wash the hair the night before, with no oil or gel', 'Keep taking medicines unless the doctor says otherwise', 'Ask the doctor whether the patient should sleep less beforehand', 'Choose a quiet room', 'Have the doctor’s request ready'],
      know: 'During a seizure, turn the person on their side and move hard objects away. If it lasts more than five minutes, call 1122.',
      faqs: [
        ['Does an EEG hurt?', 'No. The sensors only record. They do not send electricity into the head.'],
        ['Who explains the result?', 'Take the report to the doctor who asked for the test, usually a neurologist.'],
      ],
    },
    ur: {
      name: 'گھر پر ای ای جی',
      title: 'لاہور میں گھر پر ای ای جی: Rs. 15,000 سے',
      description: 'لاہور میں گھر پر دماغ کا ٹیسٹ ای ای جی Rs. 15,000 سے، اسپیشلسٹ سے وقت لے کر۔ ان مریضوں کے لیے جنہیں ہسپتال جانا مشکل ہے۔',
      answer: 'لاہور میں گھر پر ای ای جی پرائم شفا کے ساتھ Rs. 15,000 سے شروع ہوتی ہے، اسپیشلسٹ سے وقت لے کر۔ ای ای جی سر پر چھوٹے سینسر لگا کر دماغ کی برقی سرگرمی ریکارڈ کرتی ہے۔ ڈاکٹر عموماً دورے یا بغیر وجہ بے ہوشی کے بعد یہ ٹیسٹ لکھتے ہیں۔',
      doesHead: 'تیاری کیسے کریں',
      does: ['ایک رات پہلے بال دھو لیں، تیل یا جیل نہ لگائیں', 'ڈاکٹر منع نہ کرے تو دوائیں جاری رکھیں', 'ڈاکٹر سے پوچھیں کہ کیا مریض کو کم سونا چاہیے', 'خاموش کمرہ چنیں', 'ڈاکٹر کی پرچی تیار رکھیں'],
      know: 'دورے کے دوران مریض کو کروٹ پر لٹائیں اور سخت چیزیں ہٹا دیں۔ پانچ منٹ سے زیادہ رہے تو 1122 پر کال کریں۔',
      faqs: [
        ['کیا ای ای جی میں درد ہوتا ہے؟', 'نہیں۔ سینسر صرف ریکارڈ کرتے ہیں، سر میں کرنٹ نہیں بھیجتے۔'],
        ['نتیجہ کون سمجھاتا ہے؟', 'رپورٹ اس ڈاکٹر کو دکھائیں جس نے ٹیسٹ لکھا، عموماً نیورولوجسٹ۔'],
      ],
    },
  },
];

export const bySlug = (slug: string) => services.find((s) => s.slug === slug);

/** Very short price for a button: "Rs. 4,500 for 12 hours", "from Rs. 5,000", or "Ask for the price". */
export function shortPrice(booking: string, lang: Lang): string {
  const en = lang === 'en';
  const from = (n: number) => (en ? `From ${rupees(n)}` : `${rupees(n)} سے`);
  const test = tests.find((t) => TEST_OF[booking] === t.id);
  if (test) return from(test.from);
  const slug = services.find((s) => s.booking === booking)?.slug;
  const r = shiftRates.find((x) => x.slug === slug);
  if (r) return en ? `${rupees(r.h12)} for 12 hours` : `12 گھنٹے ${rupees(r.h12)}`;
  if (slug === 'elder-care') return en ? `From ${rupees(2500)} for 12 hours` : `12 گھنٹے ${rupees(2500)} سے`;
  if (slug === 'post-surgery-care') return en ? `Nurse ${rupees(3500)} for 12 hours` : `نرس 12 گھنٹے ${rupees(3500)}`;
  if (slug === 'injections-iv-drip') return from(procedureVisit.from);
  if (slug === 'physiotherapy') return en ? `${rupees(physioSession)} a session` : `${rupees(physioSession)} فی سیشن`;
  return en ? 'Price on WhatsApp' : 'ریٹ واٹس ایپ پر';
}
const TEST_OF: Record<string, string> = { 'Digital X-Ray': 'xray', ECG: 'ecg', 'Holter Monitoring': 'holter', Ultrasound: 'us', 'Ultrasound Doppler': 'doppler', Echocardiography: 'echo', EEG: 'eeg' };

/** Booking names that share a page with another test. */
const EXTRA_NAMES: Record<string, { en: string; ur: string }> = {
  ECG: { en: 'ECG', ur: 'ای سی جی' },
  'Holter Monitoring': { en: 'Holter monitoring', ur: 'ہولٹر مانیٹرنگ' },
  Ultrasound: { en: 'Ultrasound', ur: 'الٹراساؤنڈ' },
  'Ultrasound Doppler': { en: 'Ultrasound Doppler', ur: 'الٹراساؤنڈ ڈوپلر' },
  Echocardiography: { en: 'Echocardiography', ur: 'ایکو کارڈیوگرافی' },
};
/** Name of a booked service in the reader's language. Older bookings keep the name they were made with. */
export function bookingLabel(name: string, lang: Lang): string {
  return EXTRA_NAMES[name]?.[lang] ?? services.find((s) => s.booking === name)?.[lang].name ?? name;
}
