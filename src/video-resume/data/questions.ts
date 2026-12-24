export interface Prompt {
  text: string;
  hints: [string, string, string];
}

export interface Question {
  id: string;
  /** Matches the profile tab this answer belongs to. */
  tag: string;
  prompts: Prompt[];
}

export const QUESTIONS: Question[] = [
  {
    id: 'about',
    tag: 'About',
    prompts: [
      { text: 'So, tell us about yourself.', hints: ['Your name and what you do', 'What you are building right now', 'One thing people remember you for'] },
      { text: 'How would a friend introduce you at a party?', hints: ['The one-line version', 'What you get excited about', 'Where you are based'] },
    ],
  },
  {
    id: 'proof',
    tag: 'Proof of work',
    prompts: [
      { text: 'You cut onboarding from 8–10 steps to 3–4. How?', hints: ['What was broken', 'The call you made', 'What changed afterwards'] },
      { text: 'What have you shipped that you still brag about?', hints: ['The problem', 'Your part in it', 'The result, with a number'] },
    ],
  },
  {
    id: 'experience',
    tag: 'Experience',
    prompts: [
      { text: 'What did launching a healthcare platform teach you?', hints: ['What you owned', 'The hardest week', 'What you do differently now'] },
      { text: 'Tell us about something that went wrong.', hints: ['What happened', 'What you did next', 'What you learned'] },
    ],
  },
  {
    id: 'skills',
    tag: 'Skills',
    prompts: [
      { text: 'Which skill do people come to you for?', hints: ['Name one, not ten', 'A time it saved the day', 'Who you helped'] },
      { text: 'Explain a PRD to your grandmother.', hints: ['No jargon', 'Use something from her kitchen', 'Keep it to three sentences'] },
    ],
  },
  {
    id: 'next',
    tag: 'What’s next',
    prompts: [
      { text: 'What would make you say yes to a job?', hints: ['The kind of problem', 'The kind of team', 'When you can start'] },
      { text: 'Where should your next year go?', hints: ['What you want to learn', 'What you want to own', 'What you are done with'] },
    ],
  },
  {
    id: 'fun',
    tag: 'Off the record',
    prompts: [
      { text: 'What does your resume leave out?', hints: ['An odd hobby', 'A strong opinion', 'Your chai order'] },
      { text: 'Pick a hill to die on.', hints: ['Keep it harmless', 'Commit fully', 'Dark mode counts'] },
    ],
  },
];
