import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Ban, Captions, ChevronLeft, ChevronRight, Droplets, Film, ImagePlus, Layers, Plus, RotateCcw, ScanFace, Scissors, SmilePlus, SwatchBook, Trash2, Undo2, Upload, Wallpaper,
} from 'lucide-react';
import { SCENES, sceneThumb } from './data/backgrounds';
import { LOOKS } from './data/looks';
import { STICKERS, stickerImage, type StickerDef } from './data/stickers';
import { focusOf } from './chapters';
import { clamp, clock, uid, type Background, type Clip, type Edit, type Motion, type Sticker, type TitleStyle } from './types';

interface Props {
  clips: Clip[];
  currentClip: number;
  focuses: [id: string, label: string][];
  /** Playhead position in the whole video. */
  time: number;
  edit: Edit;
  selected: string | null;
  effects: 'ready' | 'loading' | 'error';
  canUndo: boolean;
  onEdit: (patch: Partial<Edit>, key?: string) => void;
  onSelect: (id: string | null) => void;
  onSticker: (id: string, patch: Partial<Sticker>) => void;
  onRemove: (id: string) => void;
  onClips: (clips: Clip[], jumpTo?: { index: number; at: number }) => void;
  onRetake: (clip: Clip) => void;
  onAddClip: () => void;
  onUploadClip: (file: File) => void;
  onUndo: () => void;
  onFinish: () => void;
}

const TABS = [
  ['background', 'Background', Wallpaper],
  ['stickers', 'Stickers', SmilePlus],
  ['titles', 'Titles', Captions],
  ['look', 'Look', SwatchBook],
  ['clips', 'Clips', Film],
] as const;
type Tab = (typeof TABS)[number][0];
const GROUPS: StickerDef['group'][] = ['Memes', 'Wear it', 'Office', 'Reactions'];
const SPOTS = [[0.27, 0.2], [0.74, 0.24], [0.24, 0.66], [0.77, 0.62], [0.5, 0.14]];
const MOTIONS: Motion[] = ['still', 'bob', 'wiggle', 'pulse', 'spin'];

export function EditPanel(p: Props) {
  const [tab, setTab] = useState<Tab>('background');
  const tabs = useRef<HTMLDivElement>(null);
  const arrows = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const i = (TABS.findIndex((t) => t[0] === tab) + d + TABS.length) % TABS.length;
    setTab(TABS[i][0]);
    (tabs.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section className="vr-panel" aria-label="Edit your video">
      <div className="vr-tabs" role="tablist" ref={tabs} onKeyDown={arrows}>
        {TABS.map(([id, name, Icon]) => (
          <button key={id} role="tab" id={`vr-tab-${id}`} aria-selected={tab === id} aria-controls="vr-tabpanel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>
            <Icon size={18} aria-hidden /><span>{name}</span>
          </button>
        ))}
      </div>
      <div className="vr-tabpanel" role="tabpanel" id="vr-tabpanel" aria-labelledby={`vr-tab-${tab}`} key={tab}>
        {tab === 'background' && <Backgrounds {...p} />}
        {tab === 'stickers' && <Stickers {...p} />}
        {tab === 'titles' && <Titles {...p} />}
        {tab === 'look' && <Looks {...p} />}
        {tab === 'clips' && <Clips {...p} />}
      </div>
      <footer className="vr-panel-foot">
        <button className="vr-btn" onClick={p.onUndo} disabled={!p.canUndo}><Undo2 size={16} aria-hidden />Undo</button>
        <button className="vr-btn vr-primary" onClick={p.onFinish} disabled={!p.clips.length || p.effects === 'loading'}>Finish video</button>
      </footer>
    </section>
  );
}

function FileButton({ accept, onFile, children, className }: { accept: string; onFile: (f: File) => void; children: ReactNode; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className={className} onClick={() => input.current!.click()}>{children}</button>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
    </>
  );
}

export function Backgrounds({ edit, onEdit, effects }: Pick<Props, 'edit' | 'onEdit' | 'effects'>) {
  const bg = edit.background;
  const set = (background: Background, key?: string) => onEdit({ background }, key);
  const [customUrl, setCustomUrl] = useState<string>();
  const [bad, setBad] = useState(false);
  const custom = bg.kind === 'custom' ? bg.blob : null;
  useEffect(() => {
    if (!custom) { setCustomUrl(undefined); return; }
    const url = URL.createObjectURL(custom);
    setCustomUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [custom]);
  const upload = async (f: File) => {
    try { (await createImageBitmap(f)).close(); setBad(false); set({ kind: 'custom', blob: f }); } catch { setBad(true); }
  };
  return (
    <>
      <div className="vr-row3">
        <button className="vr-tile" aria-pressed={bg.kind === 'none'} onClick={() => set({ kind: 'none' })}><Ban size={20} aria-hidden />My room</button>
        <button className="vr-tile" aria-pressed={bg.kind === 'blur'} onClick={() => set({ kind: 'blur', amount: 0.5 })}><Droplets size={20} aria-hidden />Blur it</button>
        <FileButton accept="image/png,image/jpeg,image/webp" onFile={upload} className={'vr-tile' + (custom ? ' on' : '')}>
          {customUrl ? <img src={customUrl} alt="" /> : <ImagePlus size={20} aria-hidden />}{custom ? 'Change image' : 'Your image'}
        </FileButton>
      </div>
      {bad && <p className="vr-error" role="alert">That image can’t be opened. Use a PNG, JPG or WebP file.</p>}
      {bg.kind === 'blur' && (
        <label className="vr-slider"><span>Blur strength</span>
          <input type="range" min={0} max={1} step={0.05} value={bg.amount} onChange={(e) => set({ kind: 'blur', amount: +e.target.value }, 'blur')} />
        </label>
      )}
      {effects === 'loading' && <p className="vr-note" role="status">Cutting you out of your room…</p>}
      {effects === 'error' && <p className="vr-error" role="alert">Effects couldn’t load. Check your connection, then pick the background again.</p>}
      {(['serious', 'clumsy'] as const).map((g) => (
        <div key={g}>
          <h3>{g === 'serious' ? 'Serious' : 'Clumsy'}</h3>
          <div className="vr-scenes">
            {SCENES.filter((s) => s.group === g).map((s) => (
              <button key={s.id} className="vr-scene" aria-pressed={bg.kind === 'scene' && bg.id === s.id} onClick={() => set({ kind: 'scene', id: s.id })}>
                <Thumb id={s.id} /><span>{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function Thumb({ id }: { id: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => { let on = true; void sceneThumb(id).then((s) => on && setSrc(s)); return () => { on = false; }; }, [id]);
  return src ? <img src={src} alt="" /> : <i className="vr-skeleton" />;
}

function Stickers({ edit, clips, currentClip, selected, onEdit, onSelect, onSticker, onRemove }: Props) {
  const [group, setGroup] = useState<StickerDef['group']>('Memes');
  const [bad, setBad] = useState(false);
  const active = edit.stickers.find((s) => s.id === selected);
  const add = (source: string, blob?: Blob) => {
    const def = STICKERS.find((s) => s.id === source);
    const [x, y] = SPOTS[edit.stickers.length % SPOTS.length];
    const s: Sticker = {
      id: uid(), source, blob, x, y, rotation: 0, size: def?.size ?? 0.36, motion: def?.motion ?? 'still',
      clipId: def?.face ? null : clips[currentClip]?.id ?? null,
      pinned: !!def?.face, faceX: def?.face?.[0] ?? 0, faceY: def?.face?.[1] ?? 0, faceSize: def?.face?.[2] ?? 2.5,
    };
    onEdit({ stickers: [...edit.stickers, s] });
    onSelect(s.id);
  };
  const upload = async (f: File) => {
    try { (await createImageBitmap(f)).close(); setBad(false); add('custom', f); } catch { setBad(true); }
  };
  const nameOf = (s: Sticker) => STICKERS.find((d) => d.id === s.source)?.name ?? 'Your sticker';
  return (
    <>
      {active && (
        <div className="vr-inspect">
          <div className="vr-inspect-head"><strong>{nameOf(active)}</strong>
            <button className="vr-icon" aria-label={`Remove ${nameOf(active)}`} onClick={() => onRemove(active.id)}><Trash2 size={17} /></button>
          </div>
          <label className="vr-slider"><span>Size</span>
            {active.pinned
              ? <input type="range" min={0.3} max={7} step={0.05} value={active.faceSize} onChange={(e) => onSticker(active.id, { faceSize: +e.target.value })} />
              : <input type="range" min={0.08} max={1.2} step={0.01} value={active.size} onChange={(e) => onSticker(active.id, { size: +e.target.value })} />}
          </label>
          <label className="vr-slider"><span>Tilt</span><input type="range" min={-180} max={180} value={((active.rotation + 540) % 360) - 180} onChange={(e) => onSticker(active.id, { rotation: +e.target.value })} /></label>
          <div className="vr-seg" role="group" aria-label="Movement">
            {MOTIONS.map((m) => <button key={m} aria-pressed={active.motion === m} onClick={() => onSticker(active.id, { motion: m })}>{m[0].toUpperCase() + m.slice(1)}</button>)}
          </div>
          <div className="vr-toggles">
            <button aria-pressed={active.pinned} onClick={() => onSticker(active.id, { pinned: !active.pinned })}><ScanFace size={16} aria-hidden />Follow my face</button>
            <button aria-pressed={!active.clipId} onClick={() => onSticker(active.id, { clipId: active.clipId ? null : clips[currentClip].id })}><Layers size={16} aria-hidden />On every clip</button>
          </div>
        </div>
      )}
      <div className="vr-seg" role="group" aria-label="Sticker type">
        {GROUPS.map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      <div className="vr-stickers">
        {STICKERS.filter((s) => s.group === group).map((s) => (
          <button key={s.id} className="vr-sticker" onClick={() => add(s.id)} aria-label={`Add ${s.name}`} title={s.name}><img src={stickerImage(s.id).src} alt="" /></button>
        ))}
        <FileButton accept="image/png,image/webp,image/jpeg,image/gif" onFile={upload} className="vr-sticker vr-sticker-add"><Upload size={18} aria-hidden /><span>Your own</span></FileButton>
      </div>
      {bad && <p className="vr-error" role="alert">That image can’t be opened. Use a PNG, JPG, WebP or GIF file.</p>}
      {edit.stickers.length > 0 && (
        <><h3>On this video</h3>
          <ul className="vr-placed">
            {edit.stickers.map((s) => (
              <li key={s.id}><button aria-pressed={selected === s.id} onClick={() => onSelect(selected === s.id ? null : s.id)}>{nameOf(s)}<small>{s.clipId ? `Clip ${clips.findIndex((c) => c.id === s.clipId) + 1}` : 'Every clip'}</small></button></li>
            ))}
          </ul></>
      )}
    </>
  );
}

function Titles({ edit, onEdit }: Props) {
  const styles: [TitleStyle, string, string][] = [['bubble', 'Message', 'The question pops up as a chat bubble'], ['bold', 'Headline', 'The question in big type'], ['none', 'None', 'Just you talking']];
  return (
    <>
      <h3>Question style</h3>
      <div className="vr-options">
        {styles.map(([id, name, about]) => (
          <button key={id} aria-pressed={edit.titles === id} onClick={() => onEdit({ titles: id })}><i className={'vr-title-demo ' + id} aria-hidden="true"><b /></i><span><strong>{name}</strong><small>{about}</small></span></button>
        ))}
      </div>
      <label className="vr-switch"><span><strong>Name tag</strong><small>Shows your name and role on the first clip</small></span>
        <input type="checkbox" role="switch" checked={edit.nameTag} onChange={(e) => onEdit({ nameTag: e.target.checked })} />
      </label>
    </>
  );
}

function Looks({ edit, onEdit }: Props) {
  return (
    <div className="vr-looks">
      {LOOKS.map((l) => <button key={l.id} aria-pressed={edit.look === l.id} onClick={() => onEdit({ look: l.id })}><i style={{ background: l.swatch }} />{l.name}</button>)}
    </div>
  );
}

function Clips({ clips, currentClip, focuses, time, onClips, onRetake, onAddClip, onUploadClip }: Props) {
  const patch = (i: number, c: Partial<Clip>, at: number) => onClips(clips.map((k, j) => (j === i ? { ...k, ...c } : k)), { index: i, at });
  const swap = (i: number, d: number) => {
    const next = [...clips];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onClips(next);
  };
  const now = clips[currentClip];
  const cut = now ? now.trimIn + time - clips.slice(0, currentClip).reduce((n, c) => n + c.trimOut - c.trimIn, 0) : 0;
  const canCut = !!now && cut - now.trimIn > 0.5 && now.trimOut - cut > 0.5;
  // Both halves share the recording, so either can be trimmed back out again.
  const split = () => onClips(clips.flatMap((c, i) => (i === currentClip ? [{ ...c, trimOut: cut }, { ...c, id: uid(), questionId: 'part-' + uid(), question: '', trimIn: cut }] : [c])));
  return (
    <>
      <p className="vr-note">Pick what each clip talks about. That part of your profile lights up while it plays.</p>
      <ol className="vr-clips">
        {clips.map((c, i) => (
          <li key={c.id} data-current={i === currentClip || undefined}>
            <div className="vr-clip-head">
              <span><strong>{c.tag}</strong><small>{clock(c.trimOut - c.trimIn)}{c.question ? ` · ${c.question}` : ''}</small></span>
              <button className="vr-icon" aria-label={`Move ${c.tag} earlier`} disabled={i === 0} onClick={() => swap(i, -1)}><ChevronLeft size={17} /></button>
              <button className="vr-icon" aria-label={`Move ${c.tag} later`} disabled={i === clips.length - 1} onClick={() => swap(i, 1)}><ChevronRight size={17} /></button>
              {c.question && <button className="vr-icon" aria-label={`Record ${c.tag} again`} onClick={() => onRetake(c)}><RotateCcw size={16} /></button>}
              <button className="vr-icon" aria-label={`Delete ${c.tag}`} onClick={() => onClips(clips.filter((k) => k.id !== c.id))}><Trash2 size={16} /></button>
            </div>
            <label className="vr-focus"><span>Highlights</span>
              <select aria-label={`Profile section for ${c.tag}`} value={focusOf(c) ?? ''} onChange={(e) => onClips(clips.map((k) => (k.id === c.id ? { ...k, focus: e.target.value || null, cues: undefined } : k)))}>
                {[...focuses, ...(focusOf(c) && !focuses.some(([id]) => id === focusOf(c)) ? [[focusOf(c)!, c.tag]] : [])].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                <option value="">Nothing</option>
              </select>
            </label>
            <div className="vr-trim" style={{ '--a': c.trimIn / c.duration, '--b': c.trimOut / c.duration } as React.CSSProperties}>
              <input type="range" aria-label={`Start of ${c.tag}`} min={0} max={c.duration} step={0.1} value={c.trimIn} onChange={(e) => { const v = clamp(+e.target.value, 0, c.trimOut - 0.5); patch(i, { trimIn: v }, 0); }} />
              <input type="range" aria-label={`End of ${c.tag}`} min={0} max={c.duration} step={0.1} value={c.trimOut} onChange={(e) => { const v = clamp(+e.target.value, c.trimIn + 0.5, c.duration); patch(i, { trimOut: v }, v - c.trimIn - 0.1); }} />
            </div>
          </li>
        ))}
      </ol>
      <button className="vr-btn" onClick={split} disabled={!canCut}><Scissors size={16} aria-hidden />Split at playhead</button>
      <div className="vr-row2">
        <button className="vr-btn" onClick={onAddClip}><Plus size={16} aria-hidden />Answer another</button>
        <FileButton accept="video/mp4,video/webm,video/quicktime" onFile={onUploadClip} className="vr-btn"><Upload size={16} aria-hidden />Upload a clip</FileButton>
      </div>
    </>
  );
}
