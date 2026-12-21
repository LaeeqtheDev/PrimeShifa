export const brand = 'Prime Shifa';

export const contact = {
  topPhone: '0345 4071872',
  topPhoneHref: 'tel:+923454071872',
  headerPhone: '0345 4071872',
  headerPhoneHref: 'tel:+923454071872',
  whatsapp: '923454071872',
  /** Leave empty until there is a real address: it is then hidden everywhere (top bar, footer, legal pages). */
  email: '',
  address: 'Johar Town, Lahore, Pakistan',
  supportPhone: '0345 4071872',
  supportPhoneHref: 'tel:+923454071872',
  supportEmail: '',
};

export const nav: { label: string; href: string; children?: { label: string; href: string }[] }[] = [
  { label: 'Home', href: '#top' },
  { label: 'About Us', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'How It Works', href: '#how' },
  {
    label: 'Pages',
    href: '#',
    children: [
      { label: 'Care Plans', href: '#plans' },
      { label: 'Our Founder', href: '#founder' },
      { label: 'Book A Visit', href: '#appointment' },
      { label: 'Testimonials', href: '#testimonials' },
      { label: 'Case Studies', href: '#blog' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
  },
  { label: 'Contact Us', href: '#contact' },
];

export const heroSlidesText = [
  {
    title: 'Professional Home Care\nAt Your Doorstep',
    text: 'Prime Shifa Home Care Nursing Service brings elder care, patient care, wound dressing and nursing care to your home in Lahore. Book a visit in minutes and our team confirms it with you on WhatsApp.',
  },
  {
    title: 'Caring Hands For\nYour Loved Ones',
    text: 'From elderly parents to new mothers and post-surgery recovery, our nurse Riaz Ahmed brings 13 years of healthcare experience to your family. Booking is open 24/7.',
  },
];

export const benefits = [
  { title: 'Care At Home', text: 'Nursing visits at your door' },
  { title: 'Open 24/7', text: 'Book any day, any hour' },
  { title: 'WhatsApp Support', text: 'Message us any time' },
];

export const aboutList = ['13 Years In Healthcare', 'Experience From Leading Hospitals', 'Hospital-Standard Care At Home'];

export const services = [
  {
    title: 'Elder Care',
    text: 'Gentle, respectful day-to-day care for elderly family members in the comfort of their own home.',
  },
  {
    title: 'Patient Care at Home',
    text: 'Nursing support for patients who need care and monitoring at home instead of in a hospital.',
  },
  {
    title: 'Wound Dressing',
    text: 'Clean, careful dressing and wound care at home, following your doctor\'s instructions.',
  },
  {
    title: 'Nursing Care',
    text: 'General nursing care at home, arranged around your schedule and your family\'s needs.',
  },
  {
    title: 'Mother & Baby Care',
    text: 'Support for new mothers and their babies in the first weeks at home.',
  },
  {
    title: 'Post-Surgery Care',
    text: 'Help with recovery at home after surgery, so you can heal in familiar surroundings.',
  },
];

export const rehab = [
  'Care At Home',
  'Patient-Focused Care',
  'Easy WhatsApp Booking',
  'Clear Communication',
  'Respect For Privacy',
  'Family Friendly',
];

export const qualityList = [
  'Respectful, patient-focused care',
  'Clear communication with you and your family',
  'Your personal details are kept private',
];

export const accordion = [
  {
    title: 'book your visit',
    icon: 'calendar-check',
    text: 'Choose the service, your address, and a free day and time in the booking form. Booked times disappear for everyone, so there are no clashes.',
  },
  {
    title: 'get your confirmation',
    icon: 'heart-pulse',
    text: 'Your slot is reserved straight away. Our team then confirms the visit with you on WhatsApp or by phone, with the service, date and time.',
  },
  {
    title: 'care at your home',
    icon: 'hand',
    text: 'Our nursing team visits you at the time you chose, to give the care you booked.',
  },
  {
    title: 'questions or changes',
    icon: 'activity',
    text: 'Need to change a booking or ask something after a visit? Just message us on WhatsApp.',
  },
];

export const plans = [
  {
    name: 'Daily Care',
    price: 'Flexible visits',
    save: 'Daily, weekly or as needed',
    text: 'Regular care at home for elderly family members and patients, arranged around your routine.',
    recommended: true,
    features: ['Elder Care', 'Patient Care at Home', 'Nursing Care', 'Mother & Baby Care', 'Flexible visit times', 'WhatsApp support'],
  },
  {
    name: 'Recovery Care',
    price: 'Short-term care',
    save: 'Until you are back on your feet',
    text: 'Short-term care at home while you recover from surgery, injury or illness.',
    recommended: false,
    features: ['Post-Surgery Care', 'Wound Dressing', 'Nursing Care', 'Follow doctor instructions', 'Family updates', 'WhatsApp support'],
  },
];

export const founder = {
  name: 'Riaz Ahmed',
  role: 'Founder, Prime Shifa',
  photo: '/images/riaz-ahmed.jpg',
  bio: [
    'Riaz Ahmed founded Prime Shifa Home Care Nursing Service to bring hospital-standard nursing care to families in the comfort of their own homes.',
    'With 13 years in healthcare, he has worked in some of the larger, most trusted and medically well-equipped hospitals, and brings that experience to every home visit.',
  ],
  stats: [
    { value: '13+', label: 'Years in healthcare' },
    { value: '24/7', label: 'Care available' },
    { value: 'Home', label: 'Visits across Lahore' },
  ],
};

export const testimonials = [
  { name: 'Tariq Mahmood', role: 'Son of Elder Care Patient, Johar Town', text: 'Riaz Ahmed and his team have been a blessing for our family. The nurse assigned to my mother in Johar Town was gentle, always on time, and treated her with genuine respect. Having 13 years of real hospital experience behind the service gave us complete peace of mind.' },
  { name: 'Bilal Siddiqui', role: 'Post-Surgery Patient, Model Town', text: 'After my knee surgery, the last thing I wanted was frequent trips back to the hospital. Booking through the Prime Shifa website took two minutes, and the team confirmed my visit on WhatsApp the same day. Riaz personally followed up to make sure my recovery was going smoothly.' },
  { name: 'Ayesha Kamran', role: 'New Mother, DHA Phase 5', text: 'The first few weeks with a newborn are overwhelming, and the support I received from Prime Shifa made all the difference. Their nurse was calm, hygienic, and very patient with both me and my baby. I truly felt cared for in my own home.' },
  { name: 'Sadia Rehman', role: 'Daughter of Patient, Gulberg', text: 'Regular wound dressing at home for my diabetic father saved us countless tiring trips to the clinic. Riaz Ahmed\u2019s team followed the doctor\u2019s instructions to the letter, kept everything spotless, and always communicated clearly with our family.' },
  { name: 'Usman Farooq', role: 'Family Member, Wapda Town', text: 'We needed urgent home nursing care late at night, and Prime Shifa actually picked up and arranged a visit. Their clear rates before the first visit and respectful attitude made us trust them immediately. Highly recommended for anyone in Lahore.' },
  { name: 'Humaira Aziz', role: 'Patient, Bahria Town', text: 'Recovering at home instead of a hospital ward helped me heal so much faster. Riaz Ahmed\u2019s nursing staff kept track of my vitals and medication without disrupting our household routine. Truly dependable and professional care.' },
];

export type CaseStudy = {
  slug: string;
  tag: string;
  date: string;
  title: string;
  summary: string;
  facts: { label: string; value: string }[];
  challenge: string[];
  care: { title: string; text: string }[];
  outcome: string[];
  takeaways: string[];
};

// Illustrative case studies: details are composites with names removed.
// Replace with real, consented stories when available.
export const posts: CaseStudy[] = [
  {
    slug: 'elder-care-at-home',
    tag: 'Elder Care',
    date: 'december 15, 2026',
    title: 'Keeping An 82-Year-Old Safe And Independent At Home',
    summary: 'How daily nursing visits helped an elderly father stay in his own home after a fall.',
    facts: [
      { label: 'Patient', value: 'Elderly man, 82' },
      { label: 'Service', value: 'Elder Care' },
      { label: 'Duration', value: 'Ongoing, daily visits' },
      { label: 'Location', value: 'Johar Town, Lahore' },
    ],
    challenge: [
      'After a fall in the bathroom, the family was worried about leaving their father alone while they were at work. A hospital stay was not needed, but he could no longer manage his medicines, bathing and walking safely by himself.',
      'The family wanted him to stay in his own home, with a trained person checking on him every day.',
    ],
    care: [
      { title: 'Home safety check', text: 'The nurse reviewed the home and suggested simple changes: a bathroom mat, better lighting at night and a clear path to the bed.' },
      { title: 'Daily visit routine', text: 'A fixed daily visit covered blood pressure and sugar checks, medicine reminders, assisted bathing and light walking practice.' },
      { title: 'Family updates', text: 'The family received a short WhatsApp update after each visit, so nobody had to guess how the day went.' },
    ],
    outcome: [
      'He regained confidence walking around the house, took his medicines on time and had no further falls during the visits. His family could go to work knowing a nurse had checked on him.',
    ],
    takeaways: [
      'Small changes at home prevent many falls.',
      'A regular visiting time gives older people a routine and the family peace of mind.',
      'Updates after every visit keep everyone informed.',
    ],
  },
  {
    slug: 'post-surgery-recovery',
    tag: 'Post-Surgery Care',
    date: 'december 12, 2026',
    title: 'Recovering At Home After Knee Surgery',
    summary: 'A patient left hospital early and recovered comfortably at home with nursing support.',
    facts: [
      { label: 'Patient', value: 'Woman, 58' },
      { label: 'Service', value: 'Post-Surgery Care' },
      { label: 'Duration', value: '3 weeks' },
      { label: 'Location', value: 'Lahore' },
    ],
    challenge: [
      'After knee surgery the patient was discharged with instructions on wound care, medicines and movement. Her family was nervous about doing it all correctly without medical training.',
      'Travelling back to the hospital for every dressing change was tiring and painful for her.',
    ],
    care: [
      { title: 'Understanding the discharge plan', text: 'The nurse went through the surgeon\'s instructions with the family, so everyone knew what to do and what to watch for.' },
      { title: 'Dressing and wound checks', text: 'Dressings were changed at home with clean technique, and the wound was checked for redness, swelling or discharge.' },
      { title: 'Medicines and gentle movement', text: 'Medicines were given on schedule and she was helped to move as advised by her doctor.' },
    ],
    outcome: [
      'She recovered in her own bed, avoided extra hospital trips and the family knew who to call if anything looked wrong. Any concern was passed on to her surgeon promptly.',
    ],
    takeaways: [
      'Ask for the discharge instructions in writing and keep them handy.',
      'Prepare the room before coming home: bed height, a chair, a clear walkway.',
      'Call the doctor or 1122 for fever, heavy bleeding or sudden severe pain.',
    ],
  },
  {
    slug: 'wound-dressing-at-home',
    tag: 'Wound Dressing',
    date: 'december 9, 2026',
    title: 'Regular Wound Dressing For A Diabetic Patient At Home',
    summary: 'Clean, regular dressings at home helped a slow-healing wound close without repeated clinic visits.',
    facts: [
      { label: 'Patient', value: 'Man, 64' },
      { label: 'Service', value: 'Wound Dressing' },
      { label: 'Duration', value: '5 weeks' },
      { label: 'Location', value: 'Lahore' },
    ],
    challenge: [
      'A small foot wound was healing slowly. The patient found it hard to travel to a clinic every other day, and the family was unsure how often to change the dressing or what signs were serious.',
    ],
    care: [
      { title: 'Clean, planned dressings', text: 'The nurse changed the dressing on the schedule set by his doctor, using sterile supplies each time.' },
      { title: 'Watching for warning signs', text: 'Every visit included a check for swelling, colour change, smell and pain, with the doctor informed of any change.' },
      { title: 'Teaching the family', text: 'The family learned how to keep the area clean and dry between visits and when not to touch it.' },
    ],
    outcome: [
      'The wound closed steadily over five weeks. The patient stayed home, his doctor was kept updated and the family felt confident about daily care.',
    ],
    takeaways: [
      'Slow-healing wounds need regular, clean dressing and a doctor\'s guidance.',
      'Do not use home remedies on open wounds.',
      'Report redness, swelling, pus or fever to the doctor straight away.',
    ],
  },
];

export const footer = {
  heading: 'Home care nursing in Lahore',
  text: 'Prime Shifa Home Care Nursing Service provides professional care at your doorstep: elder care, patient care, wound dressing, nursing care, mother and baby care, and post-surgery care.',
  quick: ['about us', 'services', 'contact us'],
  more: ['elder care', 'patient care at home', 'wound dressing'],
  hours: ['open 24 hours', '7 days a week'],
};
