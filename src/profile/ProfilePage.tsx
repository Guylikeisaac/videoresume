import { useEffect, useRef, useState } from 'react';
import {
  Bell, BriefcaseBusiness, Camera, ChevronDown, CircleCheck, Copy, FileText, Globe, GraduationCap, House, MapPin, MessageCircleQuestion, MessageSquare, PanelLeftOpen, Pencil, RefreshCw, Search, Settings, Share2, Sparkles, Star, Sun, Trash2, UserRound, UsersRound, Video,
} from 'lucide-react';
import { VideoResumeStudio, clearAll, loadDraft, loadFinished, saveFinished, type FinishedVideo } from '../video-resume';
import avatar from './avatar.png';

const TABS = [['About', UserRound], ['Skills', Sparkles], ['Posts', MessageSquare], ['Experience', BriefcaseBusiness], ['Proof of Work', Star], ['Education', GraduationCap], ['Social', Globe]] as const;
const SUMMARY = [
  ['Specialist:', 'Product Manager with experience in Product Discovery, User Research, PRDs, User Stories, Figma, Notion, TypeScript, and REST APIs.'],
  ['Impact:', 'At SyncUp, reduced onboarding friction from 8-10 steps to 3-4 by implementing resume parsing. At Inditech, launched a healthcare platform connecting patients and doctors.'],
  ['Benchmark:', 'Versatile professional with a strong track record of end-to-end product delivery, spanning from user research and design to full-stack development and deployment.'],
];

export function ProfilePage() {
  const [open, setOpen] = useState(false);
  const [upload, setUpload] = useState<File | null>(null);
  const [video, setVideo] = useState<FinishedVideo | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [url, setUrl] = useState<{ video: string; poster?: string }>();
  const [note, setNote] = useState('');
  const intro = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const refresh = () => {
    void loadFinished().then((v) => v && setVideo(v)).catch(() => {});
    void loadDraft().then((d) => setHasDraft(!!d?.clips.length)).catch(() => {});
  };
  useEffect(refresh, []);
  useEffect(() => {
    if (!video) { setUrl(undefined); return; }
    const u = { video: URL.createObjectURL(video.blob), poster: video.poster ? URL.createObjectURL(video.poster) : undefined };
    setUrl(u);
    return () => { URL.revokeObjectURL(u.video); if (u.poster) URL.revokeObjectURL(u.poster); };
  }, [video]);

  const start = (file: File | null = null) => {
    opener.current = document.activeElement as HTMLElement;
    setNote('');
    setUpload(file);
    setOpen(true);
  };
  const pick = (f?: File) => {
    if (!f) return;
    if (f.size > 100 * 1024 * 1024) { setNote('That file is over 100 MB. Pick a smaller one.'); return; }
    if (f.type.startsWith('video/')) start(f);
    else if (f.type.startsWith('audio/')) void save({ blob: f, poster: null, duration: 0 });
    else setNote('Use a video or audio file.');
  };
  // Swap this for the SyncUp upload endpoint.
  const save = async (v: FinishedVideo) => { await saveFinished(v); setVideo(v); };
  const remove = async () => {
    if (!confirm('Delete this intro and its draft clips? This can’t be undone.')) return;
    await clearAll();
    setVideo(null);
    setHasDraft(false);
  };
  const label = hasDraft ? (video ? 'Edit video resume' : 'Finish your video resume') : 'Make a video resume';
  const isAudio = video?.blob.type.startsWith('audio/');

  return (
    <div className="app">
      <aside className="side">
        <span className="logo"><svg viewBox="0 0 24 24" aria-label="SyncUp"><path d="M12 3L21 21L12 16.5L3 21Z" fill="currentColor" /></svg></span>
        <nav aria-label="Main">{([['Home', House], ['Jobs', BriefcaseBusiness], ['Network', UsersRound], ['Messages', MessageSquare]] as const).map(([n, I]) => <button key={n} aria-label={n}><I size={19} /></button>)}</nav>
        <button aria-label="Settings" className="cog"><Settings size={17} /></button>
      </aside>
      <header className="top">
        <button aria-label="Expand sidebar"><PanelLeftOpen size={21} /></button>
        <label className="search"><Search size={16} aria-hidden /><input placeholder="Search posts, jobs, candidates..." aria-label="Search" /><kbd>⌘ K</kbd></label>
        <div className="top-right">
          <button aria-label="Help"><MessageCircleQuestion size={19} /></button><button aria-label="Notifications" className="dot"><Bell size={19} /></button><button aria-label="Theme"><Sun size={19} /></button>
          <button aria-label="Account" className="me"><img src={avatar} alt="" /><ChevronDown size={14} /></button>
        </div>
      </header>

      <main className="page">
        <div className="col">
          <section className="card hero">
            <div className="banner" role="img" aria-label="Banner: No one knows what they’re doing.">
              <p><mark>No one</mark> knows<br />what they’re doing.<Spark /></p>
              <div className="banner-actions"><button><Camera size={15} aria-hidden />Change Banner</button><button><Share2 size={15} aria-hidden />Share Profile</button></div>
            </div>
            <div className="who">
              <img className="avatar" src={avatar} alt="Kushagra" />
              <button className="edit"><Pencil size={15} aria-hidden />Edit Profile</button>
              <h1>Kushagra <Verified /></h1>
              <p className="meta"><span>Product Manager</span><i /><b>@kushagra-chaudhary-1</b><i /><b><MapPin size={14} aria-hidden /> Bengaluru, Karnataka</b></p>
              <p className="counts"><strong>10</strong> Connections <i /> <strong>4</strong> Followers</p>
            </div>
          </section>

          <nav className="card tabs" aria-label="Profile sections">{TABS.map(([n, I], i) => <button key={n} aria-current={i === 0 ? 'page' : undefined}><I size={16} aria-hidden />{n}</button>)}</nav>

          <section className="card">
            <div className="card-head"><UserRound size={19} aria-hidden /><h2>About Me</h2><button aria-label="Edit about me"><Pencil size={17} /></button></div>
            <p className="about">I’m onto something and building something great</p>
            <button className="make" onClick={() => start()}>
              <span className="mini" aria-hidden="true"><i /><Video size={17} /></span>
              <span><strong>{label}</strong><small>{hasDraft ? 'Your clips are saved on this device' : 'Say it instead of typing it. Six questions, under 3 minutes.'}</small></span>
              <em>{hasDraft ? 'Open' : 'Start'}</em>
            </button>
          </section>

          <section className="card">
            <div className="card-head"><Sparkles size={19} aria-hidden /><h2>Skills</h2><code>28 total</code><button aria-label="Edit skills"><Pencil size={17} /></button></div>
            <ul className="chips">{['Product Discovery', 'User Research', 'Competitive Analysis', 'PRDs'].map((s) => <li key={s}>{s}</li>)}<li className="more">+24 more</li></ul>
          </section>
        </div>

        <div className="col right">
          <section className="card">
            <div className="card-head small"><span className="tint"><Sparkles size={16} aria-hidden /></span><h2>AI Profile Summary</h2><button><RefreshCw size={14} aria-hidden />Generate</button><button><Copy size={14} aria-hidden />Copy</button></div>
            <ul className="summary">{SUMMARY.map(([a, b]) => <li key={a}><strong>{a}</strong> {b}</li>)}</ul>
          </section>

          <section className="card" ref={intro}>
            <div className="card-head line"><Video size={19} aria-hidden /><h2>Intro (Video / Audio)</h2>
              {video ? <span className="ok"><CircleCheck size={16} aria-hidden />Added</span> : <span className="muted">Optional</span>}</div>
            {video && url ? (
              <div className="intro">
                {isAudio ? <audio src={url.video} controls /> : <video src={url.video} poster={url.poster} controls playsInline preload="metadata" />}
                <div className="intro-actions">
                  <button onClick={() => start()}><Pencil size={15} aria-hidden />{hasDraft ? 'Edit' : 'Record a video'}</button>
                  <button onClick={remove}><Trash2 size={15} aria-hidden />Delete</button>
                </div>
              </div>
            ) : (
              <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
                <input type="file" accept="video/mp4,video/webm,video/quicktime,audio/*" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
                <strong>Upload Video or Audio Intro</strong><span>Click to browse or drag &amp; drop video or audio</span><small>MP4, WebM, MOV, MP3, WAV, M4A · Max 100MB</small><small>Up to 3 min</small>
              </label>
            )}
            {note && <p className="note" role="alert">{note}</p>}
          </section>

          <section className="card">
            <div className="card-head line"><FileText size={19} aria-hidden /><h2>Resume</h2><span className="ok"><CircleCheck size={16} aria-hidden />Uploaded</span></div>
            <div className="file"><span className="tint"><FileText size={18} aria-hidden /></span><p><strong>apmintern.pdf</strong><small>Uploaded on Nov 3, 2026</small></p></div>
          </section>
        </div>
      </main>

      {open && <VideoResumeStudio profile={{ name: 'Kushagra', role: 'Product Manager' }} upload={upload} target={() => intro.current} onSave={save}
        onClose={() => { setOpen(false); setTimeout(() => { refresh(); opener.current?.focus({ preventScroll: true }); }, 150); }} />}
    </div>
  );
}

const Verified = () => <svg className="verified" viewBox="0 0 24 24" aria-label="Verified"><path fill="#3a84e9" d="M12 1l2.6 2 3.3-.3 1.2 3 2.9 1.6-.6 3.2L23 13l-2 2.6.2 3.3-3.1 1.1-1.7 2.8-3.2-.7L10.400 23.500l-2.500-2.200-3.300 0-.9-3.200L1 16.200l.9-3.200L1 9.800l2.700-1.900.9-3.200 3.300 0L10.400 2.400Z" /><path d="M7.500 12.300l3 3 6-6.300" fill="none" stroke="#0e0e0e" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Spark = () => <svg className="spark" viewBox="0 0 60 60" aria-hidden="true"><path fill="#cda53a" d="M24 8Q27 30 47 34Q27 38 24 58Q21 38 1 34Q21 30 24 8ZM48 2Q49.500 11 58 13Q49.500 15 48 24Q46.500 15 38 13Q46.500 11 48 2ZM50 42Q51 49 58 50.500Q51 52 50 59Q49 52 42 50.500Q49 49 50 42Z" /></svg>;
