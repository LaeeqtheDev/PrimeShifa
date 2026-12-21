export const brand = 'Prime Shifa';

export const contact = {
  topPhone: '0345 4071872',
  topPhoneHref: 'tel:+923454071872',
  headerPhone: '0345 4071872',
  headerPhoneHref: 'tel:+923454071872',
  whatsapp: '923454071872',
  email: 'info@domain.com' /* TODO real email */,
  address: 'Johar Town, Lahore, Pakistan',
  supportPhone: '0345 4071872',
  supportPhoneHref: 'tel:+923454071872',
  supportEmail: 'domain@gmail.com' /* TODO real email */,
};

export const nav: { label: string; href: string; children?: string[] }[] = [
  { label: 'Home', href: '#top' },
  { label: 'About Us', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'How It Works', href: '#how' },
  {
    label: 'Pages',
    href: '#',
    children: ['Blog', 'Blog Single', 'Team', 'Team Single', 'Testimonials', 'Image Gallery', 'Video Gallery', 'FAQs', '404 Page'],
  },
  { label: 'Contact Us', href: '#contact' },
];

export const heroText = {
  title: 'Professional Home Care\nAt Your Doorstep',
  text: 'Prime Shifa Home Care Nursing Service brings elder care, patient care, wound dressing and nursing care to your home in Lahore. Book a visit in minutes and get your confirmation on WhatsApp.',
};

export const benefits = [
  { title: 'Care At Home', text: 'Nursing visits at your door' },
  { title: 'Open 24/7', text: 'Book any day, any hour' },
  { title: 'WhatsApp Support', text: 'Message us any time' },
];

export const aboutList = ['Professional Nursing Care', 'Care At Your Home', 'Personal Attention'];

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
    text: 'As soon as you book, your confirmation is sent to your WhatsApp with the service, date and time.',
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
  { name: 'Client Name', role: 'family member', text: 'Placeholder review: the nurse was kind, on time and took great care of my mother at home.' },
  { name: 'Client Name', role: 'patient', text: 'Placeholder review: booking was easy and the confirmation came straight to WhatsApp.' },
  { name: 'Client Name', role: 'new mother', text: 'Placeholder review: the support for me and my baby in the first weeks was wonderful.' },
  { name: 'Client Name', role: 'family member', text: 'Placeholder review: wound dressing at home saved us many trips to the hospital.' },
];

export const posts = [
  { tag: 'Elder Care', date: 'december 15, 2026', title: 'Simple Ways To Keep Elderly Family Members Safe At Home' },
  { tag: 'Post-Surgery Care', date: 'december 12, 2026', title: 'How To Prepare Your Home For Recovery After Surgery' },
  { tag: 'Wound Dressing', date: 'december 9, 2026', title: 'Wound Care At Home: What Families Should Know' },
];

export const footer = {
  heading: 'Home care nursing in Lahore',
  text: 'Prime Shifa Home Care Nursing Service provides professional care at your doorstep: elder care, patient care, wound dressing, nursing care, mother and baby care, and post-surgery care.',
  quick: ['about us', 'services', 'contact us'],
  more: ['elder care', 'patient care at home', 'wound dressing'],
  hours: ['open 24 hours', '7 days a week'],
};
