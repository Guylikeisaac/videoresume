import type { Chapter, Clip } from './types';

/** Clips recorded before answers were tied to the profile. */
const LEGACY: Record<string, string> = { about: 'about', skills: 'skills', experience: 'experience', proof: 'proof', next: 'social', fun: 'about' };

export const focusOf = (c: Clip) => (c.focus !== undefined ? c.focus : LEGACY[c.questionId] ?? null);

/** Which part of the finished video talks about which part of the profile. */
export function chaptersOf(clips: Clip[]): Chapter[] {
  let at = 0;
  return clips.map((c) => {
    const start = at;
    at += c.trimOut - c.trimIn;
    return { start, end: at, focus: focusOf(c), tag: c.tag, question: c.question, cues: c.cues?.map((t) => Math.max(0, t - c.trimIn)) };
  });
}
