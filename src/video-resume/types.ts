export const W = 720;
export const H = 1280;
export const CLIP_LIMIT = 30;
export const TOTAL_LIMIT = 180;

export interface Profile {
  name: string;
  role: string;
}

export interface Clip {
  id: string;
  questionId: string;
  tag: string;
  question: string;
  /** Profile section this clip talks about. null = none. */
  focus?: string | null;
  /** When each talking point began, in seconds into the recording. */
  cues?: number[];
  blob: Blob;
  duration: number;
  trimIn: number;
  trimOut: number;
}

export type Background =
  | { kind: 'none' }
  | { kind: 'blur'; amount: number }
  | { kind: 'scene'; id: string }
  | { kind: 'custom'; blob: Blob };

export type Motion = 'still' | 'bob' | 'wiggle' | 'pulse' | 'spin';

export interface Sticker {
  id: string;
  /** Library id, or 'custom' together with `blob`. */
  source: string;
  blob?: Blob;
  /** null = shown on every clip. */
  clipId: string | null;
  motion: Motion;
  rotation: number;
  /** Free placement: centre as a fraction of the frame, width as a fraction of frame width. */
  x: number;
  y: number;
  size: number;
  /** Face-pinned placement, measured in eye distances from the midpoint of the eyes. */
  pinned: boolean;
  faceX: number;
  faceY: number;
  faceSize: number;
}

export type TitleStyle = 'none' | 'bubble' | 'bold';

export interface Edit {
  background: Background;
  look: string;
  stickers: Sticker[];
  titles: TitleStyle;
  nameTag: boolean;
}

export interface Chapter {
  start: number;
  end: number;
  focus: string | null;
  tag: string;
  question: string;
  /** When each talking point begins, in seconds into this chapter. */
  cues?: number[];
  /** Face centre and width as fractions of the frame, so the round player can centre on it. */
  face?: { x: number; y: number; w: number };
}

export interface FinishedVideo {
  blob: Blob;
  poster: Blob | null;
  duration: number;
  chapters?: Chapter[];
}

export const emptyEdit: Edit = {
  background: { kind: 'none' },
  look: 'natural',
  stickers: [],
  titles: 'bubble',
  nameTag: true,
};

export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const clock = (s: number) =>
  `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
