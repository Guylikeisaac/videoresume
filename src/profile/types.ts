import { markPhrases, phrasesOf, type Guide } from '../video-resume';

/** One person's profile page. In any text, [[brackets]] mark the phrases that get selected while the video talks about it. */
export interface ProfileData {
  /** Address of the page and prefix for what is saved in the browser. */
  slug: string;
  name: string;
  role: string;
  handle: string;
  place: string;
  connections: number;
  followers: number;
  avatar: string;
  /** An image, or the "No one knows" artwork when missing. */
  banner?: string;
  hiring?: boolean;
  about?: string;
  skills: string[];
  skillCount: number;
  posts: { id: string; when: string; text: string; likes: number; comments?: number; more?: boolean }[];
  postCount: number;
  roles: { id: string; title: string; org: string; place?: string; dates: string; text: string; logo?: string; tile?: [letter: string, color: string] }[];
  projects: { id: string; title: string; text: string; tech?: string; image?: { src: string; alt: string }; dates?: string }[];
  education: { title: string; school?: string; year?: string; dates: string; note?: string }[];
  social?: boolean;
  summary: [label: string, text: string][];
  resume?: { file: string; date: string };
  guide: Guide;
}

const count = (text: string) => phrasesOf(text).length;
/** For lists where only the bracketed items light up. */
const marked = (texts: string[]) => texts.reduce((n, t) => n + t.split('[[').length - 1, 0);

/** How many phrases there are to step through for each focus target. */
export const phraseCounts = (p: ProfileData): Record<string, number> => ({
  // Without an About section, the intro lights up the summary instead.
  about: p.about ? count(p.about) : marked(p.summary.map(([, t]) => t)),
  skills: p.skills.length,
  education: marked(p.education.map((e) => e.title)),
  ...Object.fromEntries(p.posts.map((x) => ['posts:' + x.id, count(x.text)])),
  ...Object.fromEntries(p.roles.map((x) => ['experience:' + x.id, count(x.text)])),
  ...Object.fromEntries(p.projects.map((x) => ['proof:' + x.id, count(x.text)])),
});

export { markPhrases };
