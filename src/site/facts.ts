/**
 * The business facts. Every page, the structured data for Google and llms.txt read from here,
 * so a phone number or a price is changed in one place.
 */
export type Lang = 'en' | 'ur';

export const business = {
  name: 'Prime Shifa Home Care Nursing Service',
  short: 'Prime Shifa',
  phone: { show: '0345 4071872', tel: '+923454071872', schema: '+92-345-4071872' },
  phone2: { show: '0310 0471135', tel: '+923100471135', schema: '+92-310-0471135' },
  whatsapp: '923454071872',
  email: 'riazahmad99983@gmail.com',
  /** Written the way Google Maps shows it: the same address everywhere helps local ranking. */
  street: 'Shop 10, Block F2, Johar Town',
  city: 'Lahore',
  postcode: '54000',
  instagram: 'https://www.instagram.com/primeshifa__',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Prime+Shifa+Home+Care+Nursing+Service+Johar+Town+Lahore',
  founder: 'Riaz Ahmed',
  founderYears: 13,
  /** From the Google listing. Update the three together when you check it. */
  reviews: { rating: '4.9', count: 101, checked: { en: 'December 2026', ur: 'دسمبر 2026' } },
  priceDate: { en: 'December 2026', ur: 'دسمبر 2026', iso: '2026-12-24' },
} as const;

export const MONTH_DAYS = 30;

/** Staff who stay for a shift. A month is 30 shifts at the daily rate. */
export const shiftRates = [
  { slug: 'icu-nurse', h12: 4500, h24: 9000 },
  { slug: 'registered-nurse', h12: 3500, h24: 7000 },
  { slug: 'patient-caretaker', h12: 2500, h24: 5000 },
] as const;

export const procedureVisit = { from: 1000, to: 2500 } as const;
export const physioSession = 3000;

/** Tests done at home. `appointment` ones need a specialist booked first; the others depend on area and schedule. */
export const tests = [
  { id: 'xray', slug: 'x-ray-at-home', from: 5000, appointment: false, en: 'Digital X-ray', ur: 'ڈیجیٹل ایکسرے' },
  { id: 'ecg', slug: 'ecg-holter-at-home', from: 5000, appointment: false, en: 'ECG', ur: 'ای سی جی' },
  { id: 'eeg', slug: 'eeg-at-home', from: 15000, appointment: true, en: 'EEG', ur: 'ای ای جی' },
  { id: 'us', slug: 'ultrasound-at-home', from: 16000, appointment: true, en: 'Ultrasound, abdomen and pelvis', ur: 'الٹراساؤنڈ، پیٹ اور پیلوس' },
  { id: 'doppler', slug: 'ultrasound-at-home', from: 20000, appointment: true, en: 'Ultrasound Doppler', ur: 'الٹراساؤنڈ ڈوپلر' },
  { id: 'echo', slug: 'ultrasound-at-home', from: 20000, appointment: true, en: 'Echocardiography', ur: 'ایکو کارڈیوگرافی' },
  { id: 'holter', slug: 'ecg-holter-at-home', from: 25000, appointment: true, en: 'Holter monitoring', ur: 'ہولٹر مانیٹرنگ' },
] as const;

export const areas: { en: string; ur: string }[] = [
  { en: 'Johar Town', ur: 'جوہر ٹاؤن' },
  { en: 'DHA', ur: 'ڈی ایچ اے' },
  { en: 'Gulberg', ur: 'گلبرگ' },
  { en: 'Model Town', ur: 'ماڈل ٹاؤن' },
  { en: 'Bahria Town', ur: 'بحریہ ٹاؤن' },
  { en: 'Wapda Town', ur: 'واپڈا ٹاؤن' },
  { en: 'Lahore Cantt', ur: 'لاہور کینٹ' },
  { en: 'Askari', ur: 'عسکری' },
  { en: 'Garden Town', ur: 'گارڈن ٹاؤن' },
  { en: 'Allama Iqbal Town', ur: 'علامہ اقبال ٹاؤن' },
];

export const rupees = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;
export const waLink = (text: string) => `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(text)}`;
