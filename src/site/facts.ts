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

/** Real Google reviews, word for word as Google shows them. "…" is where Google cuts the text off. */
export const reviews: { name: string; when: { en: string; ur: string }; text: string }[] = [
  { name: 'Atif Bhatti', when: { en: 'December 2026', ur: 'دسمبر 2026' }, text: 'I have used Prime Shifa Home Care & Nursing Services three times, and every time my experience has been excellent. Their staff is highly professional, well-trained, cooperative, and punctual. They always provide services on time with great …' },
  { name: 'Syed Laeeq Ahmed', when: { en: 'June 2026', ur: 'جون 2026' }, text: 'I am extremely grateful to Prime Shifa Home Care Nursing Service for the outstanding care provided to my father. A special thanks to Riaz Ahmed, who personally managed my father’s wound care with exceptional professionalism, dedication, and …' },
  { name: 'Muneera Tabassum', when: { en: 'October 2026', ur: 'اکتوبر 2026' }, text: 'Excellent Service – Prime Shifa Healthcare. I am extremely satisfied with the services of Prime Shifa Healthcare. …' },
  { name: 'Iqra Iqranoreen', when: { en: 'October 2026', ur: 'اکتوبر 2026' }, text: 'Excellent Personal Care and Professional Nursing Service …' },
];
/** What reviewers mention most, as counted by Google. */
export const reviewTopics = [
  { n: 9, en: 'punctuality', ur: 'وقت کی پابندی' },
  { n: 7, en: 'compassionate team', ur: 'ہمدرد ٹیم' },
  { n: 5, en: 'helpful nurses', ur: 'مددگار نرسیں' },
] as const;

/**
 * Gallery on the landing page. To show your own photos, put a large and a small ("-s") file in public/photos and list it here.
 * These are licensed stock photos (Pexels), so the page says they are for illustration.
 */
export const gallery: { file: string; service: string; en: string; ur: string }[] = [
  { file: 'visit', service: 'Registered Nurse', en: 'A check-up on the family sofa', ur: 'گھر کے صوفے پر معائنہ' },
  { file: 'elder', service: 'Elder Care', en: 'Medicines on time', ur: 'وقت پر دوائیں' },
  { file: 'newborn', service: 'Mother & Baby Care', en: 'The first weeks with a newborn', ur: 'نومولود کے ساتھ پہلے ہفتے' },
  { file: 'arm', service: 'Physiotherapy', en: 'Getting strength back in an arm', ur: 'بازو کی طاقت واپس لانا' },
  { file: 'caretaker', service: 'Patient Caretaker', en: 'Standing up safely', ur: 'محفوظ طریقے سے کھڑے ہونا' },
  { file: 'bp', service: 'Registered Nurse', en: 'Blood pressure at home', ur: 'گھر پر بلڈ پریشر' },
  { file: 'reading', service: 'Elder Care', en: 'Company in the afternoon', ur: 'دوپہر کا ساتھ' },
  { file: 'recovery', service: 'Post-Surgery Care', en: 'Resting after surgery', ur: 'آپریشن کے بعد آرام' },
  { file: 'talk', service: 'Doctor Home Visit', en: 'Going through the treatment plan', ur: 'علاج کا طریقہ سمجھنا' },
];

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
