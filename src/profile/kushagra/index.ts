import { buildGuide } from '../../video-resume';
import type { ProfileData } from '../types';
import avatar from './avatar.png';
import edflics from './edflics.png';
import inditech from './inditech.png';

const ABOUT = 'I’m onto something and [[building something great]]';

const SKILLS = ['Product Discovery', 'User Research', 'Competitive Analysis', 'PRDs'];

const POSTS = [
  { id: 'whatsapp', when: '1w', text: 'whatsapp down ??', likes: 3 },
  { id: 'linkedin', when: '3w', text: 'LinkedIn is just Instagram for people with bills.', likes: 1 },
];

const ROLES = [
  { id: 'syncup', title: 'Founder’s Office Intern', org: 'SyncUp', dates: 'Aug 2026 – Nov 2026 • 4 mos',
    text: 'Identified candidate onboarding friction and drove [[resume parsing and profile autofill]] improvements, [[reducing onboarding from 8-10 steps to 3-4]]; shipped the feature to production. [[Interviewed candidates and recruiters]] to identify onboarding and navigation challenges; designed a guided first-time user experience, currently awaiting implementation. Conducted end-to-end testing across the application, website, AI agent, and candidate screening workflows, identifying functional issues and UI inconsistencies to improve product quality. [[Independently designed the candidate profile section]] and collaborated with 5 technical team members and 3 HR members on product decisions and execution.' },
  { id: 'inditech', title: 'Product Owner', org: 'Inditech Technologies', logo: inditech, dates: 'Jan 2026 – Mar 2026 • 3 mos',
    text: 'Developed a [[healthcare website connecting patients and doctors]] through a digital reporting workflow, contributing to full-stack development with Python for the backend; the website was launched. Conducted [[user research and competitor analysis]], translating findings into product requirements and user stories; also contributed to [[feature prioritisation, UI / UX]], development coordination, testing, and product analytics.' },
  { id: 'edflics', title: 'Product Designer', org: 'Edflics', logo: edflics, dates: 'Sep 2025 – Nov 2025 • 3 mos',
    text: '[[Designed the complete website]] for a Chicago-based EdTech startup, [[conducting user research]] to guide content and feature decisions; [[the website went live]].' },
];

const PROJECTS = [
  { id: 'bu-serves', title: 'BU Serves', text: 'Multi-Vendor Campus Services Marketplace: [[Independently developed and deployed]] a marketplace concept for booking campus restaurants, barbershops, laundry, and other services, owning [[problem discovery, UX, full-stack development]], appointment booking, and vendor management.' },
  { id: 'evalis', title: 'Evalis Portal', text: 'Academic Assessment Platform: Identified [[fragmented academic workflows]] and proposed a [[unified platform connecting students, teachers, and administrators]] through online quizzes, assignments, tests, and digital answer-sheet access.', tech: 'Tech: React.js, Node.js, Neon PostgreSQL, AWS, HTML, CSS' },
  { id: 'rk-propwell', title: 'RK Propwell', text: 'Property Listing & Lead Generation Platform: Independently developed and deployed a [[complete property listing website]] for a real estate client. Owned [[end-to-end website development]]; the site is [[actively used by the business owner]].' },
];

const DEGREE = 'B.Tech — [[Computer Science Engineering]]';

const SUMMARY: ProfileData['summary'] = [
  ['Specialist:', 'Product Manager with experience in Product Discovery, User Research, PRDs, User Stories, Figma, Notion, TypeScript, and REST APIs.'],
  ['Impact:', 'At SyncUp, reduced onboarding friction from 8-10 steps to 3-4 by implementing resume parsing. At Inditech, launched a healthcare platform connecting patients and doctors.'],
  ['Benchmark:', 'Versatile professional with a strong track record of end-to-end product delivery, spanning from user research and design to full-stack development and deployment.'],
];

export const kushagra: ProfileData = {
  slug: 'kushagra', name: 'Kushagra', role: 'Product Manager', handle: 'kushagra-chaudhary-1', place: 'Bengaluru, Karnataka',
  connections: 10, followers: 4, avatar,
  about: ABOUT, skills: SKILLS, skillCount: 28, posts: POSTS, postCount: 6, roles: ROLES, projects: PROJECTS,
  education: [{ title: DEGREE, school: 'Bennett University', year: '2027', dates: '2023–2027', note: 'Status: 2027' }],
  social: true, summary: SUMMARY, resume: { file: 'apmintern.pdf', date: 'Nov 3, 2026' },
  guide: buildGuide({
    about: ABOUT, skills: SKILLS, skillCount: 28, roles: ROLES, projects: PROJECTS,
    education: { field: 'Computer Science Engineering', school: 'Bennett University', endYear: 2027 },
  }),
};
