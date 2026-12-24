import { business } from './facts';

export const LEGAL_UPDATED = '24 December 2026';
const brand = business.short;
const address = `${business.street}, ${business.city} ${business.postcode}`;
const WA = <a href={`https://wa.me/${business.whatsapp}`} rel="noopener">WhatsApp {business.phone.show}</a>;

export function Privacy() {
  return (
    <>
      <p>
        {business.name} (“{brand}”, “we”, “us”) provides nursing and home care in Lahore, Pakistan.
        This policy explains what personal information we collect through this website, why, and the choices you have.
      </p>

      <h2>1. What we collect</h2>
      <p>When you book a visit we collect:</p>
      <ul>
        <li>your name, phone/WhatsApp number and, if you give it, your email address;</li>
        <li>the address where the visit will take place;</li>
        <li>the service, date and time you choose, and any notes you write;</li>
        <li>a short booking code, and the time you agreed to this policy.</li>
      </ul>
      <p>
        Notes you write may contain health information (for example a condition or a recent surgery). Please share only
        what the nurse needs to know. Notes are stored securely and are visible only to our team, who sign in with a private password; you can ask us to delete them at any time. We never ask patients for ID numbers, bank details or card numbers on this website.
      </p>
      <p>
        When you message us on WhatsApp, your messages are handled by WhatsApp as well as by us. We do not use
        advertising cookies or trackers on this website.
      </p>

      <h2>2. Why we use it</h2>
      <ul>
        <li>to reserve your visit and make sure two people never get the same time;</li>
        <li>to alert our team to your new booking, and to give you a booking code so you can cancel it yourself;</li>
        <li>to open a WhatsApp message with your details, which you choose whether to send to us;</li>
        <li>to contact you about your booking, for example to change or cancel it;</li>
        <li>to provide the care you requested and keep a record of our visits.</li>
      </ul>
      <p>We do not sell your information and we do not use it for marketing unless you ask us to.</p>

      <h2>3. Who handles it for us</h2>
      <p>To run the booking system we use trusted service providers who process data on our behalf:</p>
      <ul>
        <li>
          <strong>Convex</strong>, a database and hosting provider, which stores your booking details;
        </li>
        <li>
          our <strong>website hosting provider</strong>, which delivers this website to your device;
        </li>
        <li>
          <strong>Fetchply</strong>, which runs the chat assistant on this website. Messages you type into the chat are processed by this service;
        </li>
        <li>
          the <strong>notification services</strong> of our team's phones (such as Google or Apple), which carry a short
          alert with your name, service and time to the clinic phone when you book or cancel.
        </li>
      </ul>
      <p>
        These providers may store or process data outside Pakistan. Apart from them, we share your details only where
        the law requires it or where it is needed to protect someone's safety.
      </p>

      <h2>4. How long we keep it</h2>
      <p>
        We keep booking details for as long as needed to provide and follow up on your care and to meet our legal and
        record-keeping duties, then delete or anonymise them. You can ask us to delete your booking details earlier.
      </p>

      <h2>5. Your choices</h2>
      <p>
        You can ask to see the information we hold about you, correct it, or have it deleted, and you can withdraw your
        consent to be contacted at any time. Message us on {WA}
        {' '}or email <a href={`mailto:${business.email}`}>{business.email}</a>{' '}
        and we will respond within a reasonable time.
      </p>

      <h2>6. Security</h2>
      <p>
        Your booking data is sent over an encrypted connection and the public part of the booking system only shows
        which times are taken, never who booked them. No online service is perfectly secure, so please do not put
        sensitive details in the notes box unless needed.
      </p>

      <h2>7. If you apply to work with us</h2>
      <p>
        The “Work with us” form asks for your name, phone number, area, experience and the kind of work you do. If we ask you
        to join, we send you a private link where you upload documents such as your CNIC, a photo, your licence, your degree
        and a police certificate. We use them only to check who you are and that you are qualified before you visit a patient.
      </p>
      <ul>
        <li>Your files are kept in private storage at Convex and can be opened only by the Prime Shifa owner after signing in.</li>
        <li>Your link shows which documents you have sent, never the documents themselves. It stops working after 30 days.</li>
        <li>When you stop working with us, or if you ask, we delete your record and every file you sent.</li>
      </ul>

      <h2>8. Children</h2>
      <p>
        If you book care for a child, an elderly relative or another person, please make sure you are allowed to
        share their details with us.
      </p>

      <h2>9. Changes</h2>
      <p>We may update this policy. The date at the top shows when it last changed.</p>

      <h2>10. Contact</h2>
      <p>
        {brand}, {address}. Phone: <a href={`tel:${business.phone.tel}`}>{business.phone.show}</a>. WhatsApp: {WA}.
        {' '}Email: <a href={`mailto:${business.email}`}>{business.email}</a>.
      </p>
    </>
  );
}

export function Terms() {
  return (
    <>
      <p>
        By booking a visit on this website you agree to these terms. They apply to {business.name}
        in Lahore, Pakistan.
      </p>

      <h2>1. Not an emergency service</h2>
      <p>
        {brand} does not provide emergency care. If someone is in danger or needs urgent medical help, call{' '}
        <strong>1122</strong> or go to the nearest hospital immediately. Do not wait for a booking.
      </p>

      <h2>2. Information, not medical advice</h2>
      <p>
        The content on this website is general information. It is not a diagnosis or a substitute for advice from a
        doctor. Our nursing care follows the instructions of your treating doctor where relevant. Please tell us about
        any medical condition, allergy or medicine that affects your care.
      </p>

      <h2>3. Bookings</h2>
      <ul>
        <li>A booking reserves the date and time you picked and gives you a booking code. Our team will confirm the visit with you on WhatsApp or by phone.</li>
        <li>You must give a correct phone number and the full address for the visit.</li>
        <li>Visits can be booked 24 hours a day, 7 days a week, in one-hour time slots.</li>
        <li>
          To cancel, use the booking code on our <a href="/cancel">cancel page</a> (up to one hour before the visit), or message us on {WA} as early as you can. We may need to reschedule if our nurse is
          unavailable, and we will tell you as soon as possible.
        </li>
      </ul>

      <h2>4. Fees</h2>
      <p>
        Fees depend on the care needed and are agreed with you before the visit. Booking on this website does not charge
        your card or account.
      </p>

      <h2>5. Your responsibilities</h2>
      <p>
        Please provide a safe, accessible place for the visit and accurate information about the patient. We may stop or
        decline a visit if it is unsafe for the patient or our staff.
      </p>

      <h2>6. Liability</h2>
      <p>
        We provide care with reasonable skill and care. To the extent the law allows, we are not responsible for loss
        caused by events outside our control, by incorrect information given to us, or by the website being temporarily
        unavailable.
      </p>

      <h2>7. Privacy</h2>
      <p>
        How we handle your information is explained in our <a href="/privacy">Privacy Policy</a>.
      </p>

      <h2>8. Law and changes</h2>
      <p>
        These terms are governed by the laws of Pakistan. We may update them from time to time; the date at the top shows
        the latest version.
      </p>

      <h2>9. Contact</h2>
      <p>
        {address}. <a href={`tel:${business.phone.tel}`}>{business.phone.show}</a>
        {' '}<a href={`mailto:${business.email}`}>{business.email}</a>
      </p>
    </>
  );
}
