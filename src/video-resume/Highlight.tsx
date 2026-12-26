import type { Prompt } from './data/questions';

/** The question, with the words taken from the profile selected. */
export function Asked({ prompt }: { prompt: Prompt }) {
  const i = prompt.key ? prompt.text.indexOf(prompt.key) : -1;
  if (i < 0) return prompt.text;
  const end = i + prompt.key!.length;
  return <>{prompt.text.slice(0, i)}<span className="vr-sel" data-s="now">{prompt.text.slice(i, end)}</span>{prompt.text.slice(end)}</>;
}

/** The profile entry a question is about. `point` = the talking point being recorded, null = show them all. */
export function Source({ source, point }: { source: NonNullable<Prompt['source']>; point: number | null }) {
  return (
    <aside className="vr-source" aria-label="From your profile">
      <p>From your profile</p>
      <h3>{source.title}</h3>
      <div>{source.text.split(/\[\[|\]\]/).map((t, i) => {
        if (i % 2 === 0) return t;
        const n = (i - 1) / 2;
        const state = point === null || n < point ? 'done' : n === point ? 'now' : undefined;
        return <span key={i} className="vr-sel" data-s={state} style={point === null ? { transitionDelay: '0s', animationDelay: `${0.35 + n * 0.3}s` } : undefined}>{t}</span>;
      })}</div>
    </aside>
  );
}
