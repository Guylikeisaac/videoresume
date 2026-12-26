export interface Prompt {
  text: string;
  /** Talking points, in the order they get highlighted on the profile. */
  hints: string[];
  /** What lights up on the profile while this answer plays: a section, or `section:item`. */
  focus: string;
  /** Words in `text` that come straight from the profile. */
  key?: string;
  /** The profile entry this is about, with its [[phrases]] marked. */
  source?: { title: string; text: string };
  /** Replaces the question's tag when this prompt is about something else. */
  tag?: string;
}

export interface Question {
  id: string;
  /** Short name in the question list. */
  tag: string;
  prompts: Prompt[];
}

/** What the questions are written from. Descriptions may mark key phrases as [[phrase]]; otherwise they are picked automatically. */
export interface ProfileFacts {
  about: string;
  skills: string[];
  skillCount: number;
  roles: { id: string; title: string; org: string; text: string }[];
  projects: { id: string; title: string; text: string }[];
  education?: { field: string; school: string; endYear: number };
}

export interface Guide {
  questions: Question[];
  /** Choices in the editor for matching a clip to the profile by hand. */
  focuses: [id: string, label: string][];
}

/** Adds [[marks]] to text that has none: short clauses, preferring results with numbers and things the person did. */
export function markPhrases(text: string, max = 3): string {
  if (text.includes('[[')) return text;
  const clauses = text.split(/[.;:]\s|,\s|[.;]$|\sand\s(?=\w+ed\s)/).map((c) => c.trim().replace(/^(and|also|then)\s+/i, ''))
    .filter((c) => { const n = c.split(/\s+/).length; return n >= 2 && n <= 9 && !/^(including|such as|with|for|which|who)\b/i.test(c); });
  const score = (c: string) => (/\d/.test(c) ? 3 : 0) + (/^\w+(ed|ing)\b/i.test(c) ? 2 : 0);
  const best = new Set([...new Set(clauses)].sort((a, b) => score(b) - score(a)).slice(0, max));
  let out = '', rest = text;
  for (const c of clauses) {
    if (!best.delete(c)) continue;
    const i = rest.indexOf(c);
    if (i < 0) continue;
    out += rest.slice(0, i) + '[[' + c + ']]';
    rest = rest.slice(i + c.length);
  }
  return out + rest;
}

export const phrasesOf = (text: string) => [...markPhrases(text).matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]);

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
const points = (phrases: string[], extra: string[]) => [...phrases.map(upper), ...extra.slice(Math.min(extra.length, phrases.length))].slice(0, 3);
/** The phrase most worth asking about: one with a number in it, or the first. */
const headline = (phrases: string[]) => phrases.find((p) => /\d/.test(p)) ?? phrases[0];

/** Everything asked comes from what the profile says. Same order as the page, so it scrolls one way. */
export function buildGuide(p: ProfileFacts): Guide {
  const questions: Question[] = [];
  const about = headline(phrasesOf(p.about));
  const aboutSource = p.about ? { title: 'About Me', text: markPhrases(p.about) } : undefined;
  const skillSource = { title: 'Skills', text: p.skills.map((s) => `[[${s}]]`).join('  ') };
  const topSkills = p.skills.slice(0, 3);
  const intro = ['Your name and what you do', 'What you are working on now', 'One thing people remember you for'];
  questions.push({ id: 'about', tag: 'About', prompts: [
    ...(about ? [{ focus: 'about', text: `Your profile says “${about}”. What’s the story behind that?`, hints: intro, key: about, source: aboutSource }] : []),
    { focus: 'about', text: 'So, tell us about yourself.', hints: intro, source: aboutSource },
  ] });

  if (p.skills.length) questions.push({ id: 'skills', tag: 'Skills', prompts: [
    { focus: 'skills', text: p.skills.length > 1 ? `You list ${p.skillCount} skills. Where have you used these?` : `Where have you used ${p.skills[0]}?`, hints: topSkills, key: p.skills.length > 1 ? `${p.skillCount} skills` : p.skills[0], source: skillSource },
    { focus: 'skills', text: `How good are you at ${p.skills[0]}, really?`, hints: topSkills, key: p.skills[0], source: skillSource },
  ] });

  // Two roles and two projects get their own question. The rest are one tap away on "Ask me something else".
  const each = <T,>(items: T[], make: (item: T) => Question) => {
    const all = items.map(make);
    const shown = all.slice(0, 2);
    all.slice(2).forEach((q) => shown[1].prompts.push({ ...q.prompts[0], tag: q.tag }));
    questions.push(...shown);
  };
  each(p.roles, (r) => {
    const said = phrasesOf(r.text), focus = 'experience:' + r.id, key = headline(said);
    const source = { title: `${r.title}, ${r.org}`, text: markPhrases(r.text) };
    const hints = points(said, ['What you were responsible for', 'What changed because of you', 'What you learned']);
    const plain = { focus, text: `What did you do as ${r.title} at ${r.org}?`, hints, key: r.title, source };
    return { id: focus, tag: r.org, prompts: key ? [{ focus, text: `At ${r.org}: “${key}”. ${/\d/.test(key) ? 'How did you do it?' : 'What was your part in it?'}`, hints, key, source }, plain] : [plain] };
  });
  each(p.projects, (r) => {
    const said = phrasesOf(r.text), focus = 'proof:' + r.id;
    const source = { title: r.title, text: markPhrases(r.text) };
    const hints = points(said, ['The problem', 'What you built', 'Who uses it']);
    return { id: focus, tag: r.title, prompts: [
      { focus, text: `What is ${r.title}, and what did you build?`, hints, key: r.title, source },
      { focus, text: `Why did ${r.title} need to exist?`, hints, key: r.title, source },
    ] };
  });

  if (p.education) {
    const { field, school, endYear } = p.education;
    const source = { title: 'Education', text: `[[${field}]], ${school}, ${endYear}` };
    const now = endYear >= new Date().getFullYear();
    questions.push({ id: 'education', tag: 'Education', prompts: [
      { focus: 'education', text: `${now ? 'You’re studying' : 'You studied'} ${field} at ${school}. How do you use it at work?`, hints: ['What you study', 'Something you use every week', 'What you learned outside class'], key: field, source },
      { focus: 'education', text: `What did ${school} teach you that wasn’t in the syllabus?`, hints: ['Something from outside class', 'Who you learned it from', 'How you use it now'], key: school, source },
    ] });
  }
  questions.push({ id: 'next', tag: 'Contact', prompts: [
    { focus: 'social', text: 'What should someone message you about?', hints: ['The kind of problem you want', 'The kind of team you like', 'When you can start'] },
    { focus: 'social', text: 'Where should your next year go?', hints: ['What you want to learn', 'What you want to own', 'How to reach you'] },
  ] });

  return {
    questions,
    focuses: [
      ['about', 'About Me'], ...(p.skills.length ? [['skills', 'Skills'] as [string, string]] : []),
      ...p.roles.map((r): [string, string] => ['experience:' + r.id, 'Experience: ' + r.org]),
      ...p.projects.map((r): [string, string] => ['proof:' + r.id, 'Proof of Work: ' + r.title]),
      ...(p.education ? [['education', 'Education'] as [string, string]] : []), ['social', 'Social & Connect'],
    ],
  };
}
