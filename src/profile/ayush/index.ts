import type { Guide, Prompt } from '../../video-resume';
import type { ProfileData } from '../types';
import avatar from './avatar.png';
import banner from './banner.jpg';
import byjus from './byjus.png';
import impactica from './impactica.png';
import microsoft from './microsoft.png';
import tote from './tote.jpg';
import unacademy from './unacademy.png';

const SKILLS = ['Flutter', 'Figma', 'HR', 'ATS'];

const SUMMARY: ProfileData['summary'] = [
  ['Specialist:', 'CEO with [[7 years in HR]], talent acquisition, and scaling teams; skilled in Figma, ATS, budgeting, negotiation, and Flutter.'],
  ['Impact:', '[[Founded SyncUp]] (India’s first professional networking platform) and Naukri Ninja, which [[hired 15,000+ professionals]] and generated ₹1Cr revenue for clients like HDFC, BYJU’S, and Unacademy.'],
  ['Benchmark:', 'Top performer in scaling recruitment operations from 50 to 500+ at Relevel by Unacademy and leading senior hires at Unacademy during hypergrowth.'],
];

const POST = 'We crossed [[50,000+ users on SyncUp]] two weeks ago! 🚀\n\nA big THANK YOU to everyone who joined us, trusted us, and continues to be part of this journey. ...';

const ROLES: ProfileData['roles'] = [
  { id: 'syncup', title: 'Founder & CEO', org: 'SyncUp', place: 'Bengaluru, Karnataka', dates: 'Jul 2026 – Present • 6 mos', text: 'Syncup is [[India’s first professional networking platform]]' },
  { id: 'naukri-ninja', title: 'Founder', org: 'Naukri Ninja', place: 'Bhopal, Madhya Pradesh', dates: 'Jul 2022 – Jun 2025 • 3 yrs', tile: ['N', '#8437dc'],
    text: 'Built and scaled a [[profitable recruitment company]] delivering quality hiring at scale. [[Helped 15,000 professionals get hired]], [[generating 1,00,00,000 INR in revenue]], and successfully hired for leading brands including HDFC, BYJU S, upGrad, Unacademy, and many more. Known for strong client trust, fast closures, and a high-quality candidate experience.' },
  { id: 'relevel', title: 'Talent Acquisition (Early Member)', org: 'Relevel by Unacademy', place: 'Bengaluru, Karnataka', dates: 'Apr 2021 – Aug 2022 • 1 yr 5 mos', tile: ['R', '#3f8f84'],
    text: 'Played a key role in scaling hiring operations [[from 50 to 500 team members]], supporting rapid growth across multiple functions. [[Built hiring processes]], [[partnered closely with business leaders]], and focused on speed, quality, and a strong candidate experience during hypergrowth.' },
  { id: 'unacademy', title: 'Senior Talent Specialist', org: 'Unacademy', place: 'Bengaluru, Karnataka', dates: 'Apr 2021 – Mar 2022 • 1 yr', logo: unacademy,
    text: '[[Led senior-level hiring]] across key business and leadership roles during a high-growth phase. [[Partnered closely with founders]] and business leaders to close critical positions, [[build strong hiring pipelines]], and ensure a high-quality candidate experience at scale.' },
  { id: 'impactica', title: 'Senior Consultant', org: 'IMPACTICA SOLUTIONS', place: 'India', dates: 'May 2020 – Apr 2021 • 1 yr', logo: impactica, text: '' },
  { id: 'byjus', title: 'Business Specialist', org: 'BYJU’S', place: 'Bengaluru, Karnataka', dates: 'Jan 2020 – Dec 2020 • 1 yr', logo: byjus, text: 'World’s largest Edtech company' },
  { id: 'microsoft', title: 'Recruitment Associate', org: 'Microsoft', place: 'India', dates: 'Jul 2018 – Jan 2020 • 1 yr 7 mos', logo: microsoft, text: '' },
];

const PROJECT = '[[India’s own professional network]]';
const DEGREE = '[[Bachelor of Business Administration - BBA]], Mass and communication';

const role = (id: string) => { const r = ROLES.find((x) => x.id === id)!; return { title: `${r.title}, ${r.org}`, text: r.text || r.dates }; };
const summary: Prompt['source'] = { title: 'AI Profile Summary', text: SUMMARY.slice(0, 2).map(([, t]) => t).join('\n\n') };
const skills: Prompt['source'] = { title: 'Skills', text: SKILLS.map((s) => `[[${s}]]`).join('  ') };

/** Written for this profile. `key` is always wording from the profile itself. */
const GUIDE: Guide = {
  questions: [
    { id: 'about', tag: 'Intro', prompts: [
      { focus: 'about', key: '7 years in HR', text: 'After 7 years in HR and hiring, why start SyncUp?', hints: ['7 years in HR', 'Founded SyncUp', 'Hired 15,000+ professionals'], source: summary },
      { focus: 'about', text: 'Who are you, in 15 seconds?', hints: ['7 years in HR', 'Founded SyncUp', 'Hired 15,000+ professionals'], source: summary },
    ] },
    { id: 'skills', tag: 'Skills', prompts: [
      { focus: 'skills', key: 'Flutter and Figma', text: 'A CEO who lists Flutter and Figma. Do you still build?', hints: ['Flutter', 'Figma', 'HR'], source: skills },
      { focus: 'skills', key: 'HR', text: 'What does HR teach you about building a product?', hints: ['Flutter', 'Figma', 'HR'], source: skills },
    ] },
    { id: 'posts', tag: '50,000+ users', prompts: [
      { focus: 'posts:users', key: '50,000+ users', text: 'SyncUp crossed 50,000+ users. What got you there?', hints: ['50,000+ users on SyncUp', 'What worked', 'Who you want to thank'], source: { title: 'Your post', text: POST } },
      { focus: 'posts:users', key: '50,000+ users', text: 'What did the first 50,000+ users teach you?', hints: ['50,000+ users on SyncUp', 'Something that surprised you', 'What you changed'], source: { title: 'Your post', text: POST } },
    ] },
    { id: 'syncup', tag: 'SyncUp', prompts: [
      { focus: 'experience:syncup', key: 'India’s first professional networking platform', text: 'You call SyncUp “India’s first professional networking platform”. Why did India need one?', hints: ['What was missing', 'Who it is for', 'What SyncUp does differently'], source: role('syncup') },
      { focus: 'proof:syncup', key: 'India’s own professional network', text: 'What is “India’s own professional network”, in one line?', hints: ['What it is', 'Who it helps', 'Where it goes next'], source: { title: 'Proof of Work: SyncUp', text: PROJECT } },
    ] },
    { id: 'naukri-ninja', tag: 'Naukri Ninja', prompts: [
      { focus: 'experience:naukri-ninja', key: '15,000 professionals get hired', text: 'Naukri Ninja helped 15,000 professionals get hired. How?', hints: ['Profitable recruitment company', 'Helped 15,000 professionals get hired', 'Generating 1,00,00,000 INR in revenue'], source: role('naukri-ninja') },
      { focus: 'experience:naukri-ninja', key: 'HDFC', text: 'How did you win clients like HDFC?', hints: ['Profitable recruitment company', 'Helped 15,000 professionals get hired', 'Generating 1,00,00,000 INR in revenue'], source: role('naukri-ninja') },
    ] },
    { id: 'relevel', tag: 'Relevel', prompts: [
      { focus: 'experience:relevel', key: 'from 50 to 500 team members', text: 'Relevel went from 50 to 500 team members. What was the hardest part?', hints: ['From 50 to 500 team members', 'Built hiring processes', 'Partnered closely with business leaders'], source: role('relevel') },
      { focus: 'experience:unacademy', tag: 'Unacademy', key: 'senior-level hiring', text: 'You led senior-level hiring at Unacademy. How do you spot a leader?', hints: ['Led senior-level hiring', 'Partnered closely with founders', 'Build strong hiring pipelines'], source: role('unacademy') },
      { focus: 'experience:microsoft', tag: 'Microsoft', key: 'Recruitment Associate', text: 'You were a Recruitment Associate at Microsoft. What stayed with you?', hints: ['What you did there', 'What you learned', 'What you use at SyncUp'], source: role('microsoft') },
      { focus: 'experience:byjus', tag: 'BYJU’S', key: 'Business Specialist', text: 'What did you learn as a Business Specialist at BYJU’S?', hints: ['What you did there', 'What you learned', 'What you use at SyncUp'], source: role('byjus') },
    ] },
    { id: 'education', tag: 'Education', prompts: [
      { focus: 'education', key: 'BBA', text: 'Has your BBA from St. Aloysius helped you run a startup?', hints: ['What you studied', 'What you actually use', 'What you learned on the job'], source: { title: 'Education', text: DEGREE + '\nSt. Aloysius, 2018–2020' } },
    ] },
    { id: 'hiring', tag: 'Hiring', prompts: [
      { focus: 'hero', key: 'Hiring', text: 'Your profile says “Hiring”. Who should message you?', hints: ['Who you are looking for', 'What they would work on', 'How to stand out'], source: { title: 'Ayush Patel, CEO at SyncUp', text: '[[Hiring]]' } },
    ] },
  ],
  focuses: [
    ['about', 'AI Profile Summary'], ['skills', 'Skills'], ['posts:users', 'Post: 50,000+ users'],
    ...ROLES.map((r): [string, string] => ['experience:' + r.id, 'Experience: ' + r.org]),
    ['proof:syncup', 'Proof of Work: SyncUp'], ['education', 'Education'], ['hero', 'Name and Hiring badge'],
  ],
};

export const ayush: ProfileData = {
  slug: 'ayush', name: 'Ayush Patel', role: 'CEO at SyncUp', handle: 'ayushpatel', place: 'Bengaluru, Karnataka',
  connections: 198, followers: 462, avatar, banner, hiring: true,
  skills: SKILLS, skillCount: 10, posts: [{ id: 'users', when: '2w', text: POST, likes: 60, comments: 9, more: true }], postCount: 6,
  roles: ROLES,
  projects: [{ id: 'syncup', title: 'SyncUp', text: PROJECT, dates: 'Jan 2026 – Present', image: { src: tote, alt: 'A tote bag printed with SyncUp and the word ambitious' } }],
  education: [{ title: DEGREE, school: 'St. Aloysius', dates: '2018–2020' }, { title: 'St Aloysius High School', dates: '2002–2017' }],
  summary: SUMMARY, guide: GUIDE,
};
