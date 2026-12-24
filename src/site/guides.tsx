import type { ReactNode } from 'react';
import { business } from './facts';

export type Guide = { slug: string; crumb: string; h1: string; title: string; description: string; byline: string; date: string; body: ReactNode };
const byline = `From the Prime Shifa team in Johar Town. Updated ${business.priceDate.en}.`;

export const guides: Guide[] = [
  {
    slug: 'home-nursing-cost-lahore', crumb: 'Cost', date: business.priceDate.iso, byline,
    h1: 'How much does home nursing cost in Lahore?',
    title: 'Home Nursing Cost in Lahore (2026): Rates and Examples',
    description: 'Nurse, ICU nurse and caretaker rates in Lahore, with worked examples for a week, a month and single visits.',
    body: (
      <>
        <p className="doc__answer">At Prime Shifa, a caretaker costs Rs. 2,500 for a 12-hour shift, a registered nurse Rs. 3,500 and an ICU nurse Rs. 4,500. A 24-hour day costs exactly twice that. A single injection or drip visit is Rs. 1,000 to Rs. 2,500.</p>
        <h2>Three worked examples</h2>
        <table className="sums">
          <thead><tr><th scope="col">Situation</th><th scope="col">What to book</th><th scope="col">Cost</th></tr></thead>
          <tbody>
            <tr><th scope="row">Father home after bypass, first week</th><td>Registered nurse, 24 hours, 7 days</td><td>Rs. 49,000</td></tr>
            <tr><th scope="row">Mother needs help while family is at work</th><td>Caretaker, 12 hours, 30 days</td><td>Rs. 75,000</td></tr>
            <tr><th scope="row">Patient on a ventilator at home</th><td>ICU nurse, 24 hours, 30 days</td><td>Rs. 270,000</td></tr>
          </tbody>
        </table>
        <h2>What makes the price go up</h2>
        <p>The skill needed matters most: an ICU nurse costs Rs. 1,000 more per shift than a registered nurse. Hours come next, since a night and a day are two shifts. Distance can add to a single visit, because the nurse travels for one short job.</p>
        <h2>How to pay less without cutting corners</h2>
        <ul>
          <li>Use a caretaker for washing, meals and company, and add a nurse visit for injections.</li>
          <li>Ask the doctor which hours need a nurse. Some patients only need one at night.</li>
          <li>Step down as the patient improves: ICU nurse, then registered nurse, then single visits.</li>
        </ul>
        <h2>What to get in writing</h2>
        <p>Ask any agency for the rate per shift, what a shift includes, who replaces a nurse who is ill, and whether travel is extra. A WhatsApp message counts. <a href="/prices">Our full price list is here</a>.</p>
      </>
    ),
  },
  {
    slug: 'icu-nurse-registered-nurse-or-caretaker', crumb: 'Who to book', date: business.priceDate.iso, byline,
    h1: 'ICU nurse, registered nurse or caretaker: who do you need?',
    title: 'ICU Nurse, Registered Nurse or Caretaker? How to Choose',
    description: 'A plain comparison of what each one does at home, what they cost in Lahore, and when to choose which.',
    body: (
      <>
        <p className="doc__answer">Choose a caretaker if the patient needs help with daily life. Choose a registered nurse if there are injections, a drip, a wound or a catheter. Choose an ICU nurse if the patient has a ventilator, a tracheostomy or readings that can change within minutes.</p>
        <h2>Side by side</h2>
        <table className="sums">
          <thead><tr><th scope="col">The patient needs</th><th scope="col">Caretaker</th><th scope="col">Registered nurse</th><th scope="col">ICU nurse</th></tr></thead>
          <tbody>
            <tr><th scope="row">Bathing, meals, company</th><td>Yes</td><td>Yes</td><td>Yes</td></tr>
            <tr><th scope="row">Injections and drips</th><td>No</td><td>Yes</td><td>Yes</td></tr>
            <tr><th scope="row">Wound dressing, catheter</th><td>No</td><td>Yes</td><td>Yes</td></tr>
            <tr><th scope="row">Ventilator, tracheostomy</th><td>No</td><td>No</td><td>Yes</td></tr>
            <tr><th scope="row">12 hours costs</th><td>Rs. 2,500</td><td>Rs. 3,500</td><td>Rs. 4,500</td></tr>
          </tbody>
        </table>
        <h2>Ask the hospital before discharge</h2>
        <ul>
          <li>Which medicines are injections, and at what times?</li>
          <li>Which readings must be written down, and how often?</li>
          <li>What should make us call a doctor, and what should make us call 1122?</li>
        </ul>
        <p>Send the answers to us with the discharge summary. If your list has no injections, wounds or machines on it, you probably do not need to pay for a nurse all day.</p>
      </>
    ),
  },
  {
    slug: 'check-a-home-nurse', crumb: 'Checks', date: business.priceDate.iso, byline,
    h1: 'What to check before a nurse comes to your home',
    title: 'Hiring a Home Nurse in Lahore: 6 Things to Check First',
    description: 'Six checks for any home nurse or agency in Lahore: ID, council licence, police certificate, experience, written rate and a replacement.',
    body: (
      <>
        <p className="doc__answer">Before a nurse starts at your home, see their CNIC, their Pakistan Nursing and Midwifery Council (PNMC) licence and a police certificate. Then agree the rate in writing. Use this list with any agency, including us.</p>
        <h2>The person</h2>
        <ul>
          <li>CNIC: does the photo match the person at the door?</li>
          <li>PNMC licence: is it a nurse’s licence, and is it in date? PNMC used to be called PNC, so older cards may say that.</li>
          <li>Police certificate: ask when it was issued.</li>
          <li>Experience: for an ICU patient, ask for a letter from the hospital where they worked.</li>
        </ul>
        <h2>The arrangement</h2>
        <ul>
          <li>The rate, the hours and the start date, in a message you can keep.</li>
          <li>Who comes if the nurse is ill or it does not work out.</li>
        </ul>
        <h2>On the first day</h2>
        <p>Show the nurse the prescription and the medicines, and watch the first dose being given. Put the doctor’s number and 1122 where everyone can see them. Ask for a written note at the end of each shift: medicines given, readings, food and sleep.</p>
        <p>Caretakers are not nurses and do not need a PNMC licence. They should not give injections.</p>
      </>
    ),
  },
];
