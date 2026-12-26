import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck, Bell, Bookmark, BriefcaseBusiness, Camera, ChevronDown, ChevronRight, CircleCheck, Copy, Ellipsis, ExternalLink, FileText, Globe, GraduationCap, Heart, House, Mail, MapPin, MessageCircle, MessageCircleQuestion, MessageSquare, PanelLeftOpen, Pencil, Play, RefreshCw, Search, Settings, Share2, Sparkles, Star, Sun, Trash2, UserRound, UsersRound, Video,
} from 'lucide-react';
import { ResumePlayer, VideoResumeStudio, chaptersOf, clearAll, loadDraft, loadFinished, saveFinished, type FinishedVideo, type PlayerHandle } from '../video-resume';
import { markPhrases, phraseCounts, type ProfileData } from './types';
import { domId, useTour } from './useTour';

const TABS = [['about', 'About', UserRound], ['skills', 'Skills', Sparkles], ['posts', 'Posts', MessageSquare], ['experience', 'Experience', BriefcaseBusiness], ['proof', 'Proof of Work', Star], ['education', 'Education', GraduationCap], ['social', 'Social', Globe]] as const;

export function ProfilePage({ person: me }: { person: ProfileData }) {
  const [open, setOpen] = useState(false);
  const [upload, setUpload] = useState<File | null>(null);
  const [video, setVideo] = useState<FinishedVideo | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [url, setUrl] = useState<{ video: string; poster?: string }>();
  const [note, setNote] = useState('');
  const tabs = TABS.filter(([id]) => (id === 'about' ? me.about : id === 'social' ? me.social : true));
  const [tab, setTab] = useState<string>(tabs[0][0]);
  const [watch, setWatch] = useState<{ origin?: DOMRect } | null>(null);
  const player = useRef<PlayerHandle>(null);
  const tour = useTour(useMemo(() => phraseCounts(me), [me]));
  const intro = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const refresh = () => {
    void Promise.all([loadFinished(), loadDraft()]).then(([v, d]) => {
      setHasDraft(!!d?.clips.length);
      if (!v) return;
      // Videos finished before the profile tour existed: work the sections out from the saved clips.
      const known = d?.clips.length ? chaptersOf(d.clips) : [];
      if (!v.chapters && known.length && Math.abs(known[known.length - 1].end - v.duration) < 0.5) v = { ...v, chapters: known };
      setVideo(v);
    }).catch(() => {});
  };
  useEffect(refresh, []);
  useEffect(() => {
    if (!video) { setUrl(undefined); return; }
    const u = { video: URL.createObjectURL(video.blob), poster: video.poster ? URL.createObjectURL(video.poster) : undefined };
    setUrl(u);
    return () => { URL.revokeObjectURL(u.video); if (u.poster) URL.revokeObjectURL(u.poster); };
  }, [video]);

  const play = (from: HTMLElement) => {
    opener.current = from;
    setWatch({ origin: (from.closest('.intro-poster') ?? from).getBoundingClientRect() });
  };
  const stop = () => { setWatch(null); tour.onCue(null); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); };
  const openTab = (id: string) => {
    setTab(id);
    // While the video plays beside the profile, a tab jumps to that answer.
    if (watch && player.current?.seekTo(id)) { tour.follow(); return; }
    tour.reveal(id);
  };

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

  const section = tour.focus?.split(':')[0];
  const onTab = tabs.some(([id]) => id === section);
  useEffect(() => { if (section && onTab) setTab(section); }, [section, onTab]);
  /** Props for a profile section, and for one entry inside it. */
  const block = (id: string) => ({ id: domId(id), 'data-lit': (tour.lit && section === id) || undefined, 'data-narrow': (tour.lit && section === id && tour.focus!.includes(':')) || undefined });
  const entry = (id: string) => ({ id: domId(id), 'data-lit': (tour.lit && tour.focus === id) || undefined });
  const step = (id: string) => (tour.lit && tour.focus === id ? tour.step : -1);

  const make = (
        <button className="make" onClick={() => start()}>
          <span className="mini" aria-hidden="true"><i /><Video size={17} /></span>
          <span><strong>{label}</strong><small>{hasDraft ? 'Your clips are saved on this device' : `${me.guide.questions.length} questions from your own profile, 15 seconds each.`}</small></span>
          <em>{hasDraft ? 'Open' : 'Start'}</em>
        </button>
  );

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
          <button aria-label="Account" className="me"><img src={me.avatar} alt="" /><ChevronDown size={14} /></button>
        </div>
      </header>

      <main className="page" data-tour={tour.lit || undefined} data-watching={!!watch || undefined}>
        <div className="col">
          <section className="card hero" {...block('hero')}>
            <div className="banner" data-image={!!me.banner || undefined} role="img" aria-label={me.banner ? 'Banner: Earth at night from space' : 'Banner: No one knows what they’re doing.'}>
              {me.banner ? <img src={me.banner} alt="" /> : <p><mark>No one</mark> knows<br />what they’re doing.<Spark /></p>}
              <div className="banner-actions"><button><Camera size={15} aria-hidden />Change Banner</button><button><Share2 size={15} aria-hidden />Share Profile</button></div>
            </div>
            <div className="who">
              <img className="avatar" src={me.avatar} alt={me.name} />
              <div className="who-actions">
                {video && !isAudio && <button className="watch" onClick={(e) => play(e.currentTarget)}><Play size={15} fill="currentColor" aria-hidden />Video resume</button>}
                <button className="edit" aria-label="Edit Profile"><Pencil size={15} aria-hidden />Edit Profile</button>
              </div>
              <h1>{me.name} <Verified />{me.hiring && <span className="hiring"><BriefcaseBusiness size={14} aria-hidden />Hiring</span>}</h1>
              <p className="meta"><span>{me.role}</span><i /><b>@{me.handle}</b><i /><b><MapPin size={14} aria-hidden /> {me.place}</b></p>
              <p className="counts"><strong>{me.connections}</strong> Connections <i /> <strong>{me.followers}</strong> Followers</p>
            </div>
          </section>

          <nav className="card tabs" aria-label="Profile sections" ref={tour.tabs} data-tour={onTab || undefined}>
            {tabs.map(([id, n, I]) => <button key={id} aria-current={id === (section ?? tab) ? 'true' : undefined} onClick={() => openTab(id)}><I size={16} aria-hidden />{n}</button>)}
          </nav>

          {me.about ? (
            <section className="card block" {...block('about')}>
              <div className="card-head"><UserRound size={19} aria-hidden /><h2>About Me</h2><button aria-label="Edit about me"><Pencil size={17} /></button></div>
              <p className="about"><Phrases text={me.about} step={step('about')} /></p>
              {make}
            </section>
          ) : make}

          <section className="card block" {...block('skills')}>
            <div className="card-head"><Sparkles size={19} aria-hidden /><h2>Skills</h2><code>{me.skillCount} total</code><button aria-label="Edit skills"><Pencil size={17} /></button></div>
            <ul className="chips">{me.skills.map((s, i) => <li key={s} data-s={state(i, step('skills'))}>{s}</li>)}<li className="more">+{me.skillCount - me.skills.length} more</li></ul>
          </section>

          <section className="block open" {...block('posts')}>
            <div className="card-head"><MessageSquare size={19} aria-hidden /><h2>Posts</h2><code>{me.postCount} posts</code><button className="all">All posts<ChevronRight size={15} aria-hidden /></button></div>
            {me.posts.map((p) => (
              <article className="card post entry" key={p.id} {...entry('posts:' + p.id)}>
                <header><img src={me.avatar} alt="" /><p><strong>{me.name}</strong> <Verified /> <span>@{me.handle}</span><i /><span>{p.when}</span><small>{me.role}</small></p><button aria-label="More"><Ellipsis size={18} /></button></header>
                <p>{p.text.includes('[[') ? <Phrases text={p.text} step={step('posts:' + p.id)} /> : p.text}</p>
                {p.more && <button className="show-more">show more...</button>}
                <footer><button aria-label={`${p.comments ?? 0} comments`}><MessageCircle size={18} aria-hidden />{p.comments ?? 0}</button><button className="liked" aria-label={`${p.likes} likes`}><Heart size={18} fill="currentColor" aria-hidden />{p.likes}</button><button aria-label="0 saves"><Bookmark size={18} aria-hidden />0</button><button aria-label="Share"><Share2 size={18} aria-hidden /></button></footer>
              </article>
            ))}
            <button className="card show-all">Show all {me.postCount} posts<ChevronRight size={16} aria-hidden /></button>
          </section>

          <section className="card block" {...block('experience')}>
            <div className="card-head"><BriefcaseBusiness size={19} aria-hidden /><h2>Work Experience</h2><code>{me.roles.length} roles</code><button aria-label="Edit work experience"><Pencil size={17} /></button></div>
            <ol className="roles">
              {me.roles.map((r) => (
                <li key={r.id} className="entry" {...entry('experience:' + r.id)}>
                  <span className="org" style={r.tile && { background: r.tile[1] }}>{r.logo ? <img src={r.logo} alt="" /> : r.tile ? r.tile[0] : <Mark />}</span>
                  <div><h3>{r.title}</h3><code>{r.dates}</code><p className="at">{r.org}{r.place && <><i /><span>{r.place}</span></>}<i /><span>Hybrid</span></p>{r.text && <p><Phrases text={r.text} step={step('experience:' + r.id)} /></p>}</div>
                </li>
              ))}
            </ol>
          </section>

          <section className="block open" {...block('proof')}>
            <div className="card-head"><Star size={19} aria-hidden /><h2>Proof of Work</h2><code>{me.projects.length} total</code><button aria-label="Edit proof of work"><Pencil size={17} /></button></div>
            {me.projects.map((p) => (
              <article key={p.id} className="card project entry" {...entry('proof:' + p.id)}>
                {p.dates && <code>{p.dates}</code>}<h3>{p.title}</h3><p><Phrases text={p.text} step={step('proof:' + p.id)} /></p>{p.tech && <p>{p.tech}</p>}
                {p.image && <img src={p.image.src} alt={p.image.alt} />}
                <button><Globe size={15} aria-hidden />Live Demo<ExternalLink size={14} aria-hidden /></button>
              </article>
            ))}
          </section>

          <section className="card block" {...block('education')}>
            <div className="card-head"><GraduationCap size={19} aria-hidden /><h2>Education</h2><code>{me.education.length} total</code><button className="verify"><BadgeCheck size={16} aria-hidden />Verify</button><button aria-label="Edit education"><Pencil size={17} /></button></div>
            <ol className="roles">
              {me.education.map((e) => (
                <li key={e.title}>
                  <span className="org school"><GraduationCap size={20} aria-hidden /></span>
                  <div><h3>{e.title.includes('[[') ? <Phrases text={e.title} step={step('education')} /> : e.title}</h3><code>{e.dates}</code>{e.school && <p className="at">{e.school}{e.year && <><i /><span>{e.year}</span></>}</p>}{e.note && <p>{e.note}</p>}</div>
                </li>
              ))}
            </ol>
          </section>

          {me.social && (
            <section className="card block" {...block('social')}>
              <div className="card-head"><Globe size={19} aria-hidden /><h2>Social &amp; Connect</h2><button aria-label="Edit social links"><Pencil size={17} /></button></div>
              <div className="links"><button aria-label="GitHub"><GitHub /></button><button aria-label="LinkedIn"><LinkedIn /></button><button aria-label="Email"><Mail size={25} strokeWidth={1.7} /></button></div>
            </section>
          )}
        </div>

        <div className="col right">
          <section className="card" {...(me.about ? {} : block('about'))}>
            <div className="card-head small"><span className="tint"><Sparkles size={16} aria-hidden /></span><h2>AI Profile Summary</h2><button><RefreshCw size={14} aria-hidden />Generate</button><button><Copy size={14} aria-hidden />Copy</button></div>
            <ul className="summary">{me.summary.map(([a, b], i) => (
              // Phrases are numbered across the whole list.
              <li key={a}><strong>{a}</strong> {b.includes('[[') ? <Phrases text={b} step={me.about ? -1 : step('about')} from={me.summary.slice(0, i).join().split('[[').length - 1} /> : b}</li>
            ))}</ul>
          </section>

          <section className="card" ref={intro}>
            <div className="card-head line"><Video size={19} aria-hidden /><h2>Intro (Video / Audio)</h2>
              {video ? <span className="ok"><CircleCheck size={16} aria-hidden />Added</span> : <span className="muted">Optional</span>}</div>
            {video && url ? (
              <div className="intro">
                {isAudio ? <audio src={url.video} controls /> : (
                  <button className="intro-poster" onClick={(e) => play(e.currentTarget)} aria-label="Play video resume">
                    {url.poster ? <img src={url.poster} alt="" /> : <video src={url.video} muted playsInline preload="metadata" />}
                    <span className="intro-foot"><span className="intro-play"><Play size={21} fill="currentColor" aria-hidden /></span><strong>Video resume</strong><time>{length(video.duration)}</time></span>
                  </button>
                )}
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

          {me.resume && (
            <section className="card">
              <div className="card-head line"><FileText size={19} aria-hidden /><h2>Resume</h2><span className="ok"><CircleCheck size={16} aria-hidden />Uploaded</span></div>
              <div className="file"><span className="tint"><FileText size={18} aria-hidden /></span><p><strong>{me.resume.file}</strong><small>Uploaded on {me.resume.date}</small></p></div>
            </section>
          )}
        </div>
      </main>

      {open && <VideoResumeStudio profile={me} guide={me.guide} upload={upload} target={() => intro.current} onSave={save}
        onClose={() => { setOpen(false); setTimeout(() => { refresh(); opener.current?.focus({ preventScroll: true }); }, 150); }} />}
      {watch && video && url && <ResumePlayer ref={player} profile={me} video={video} src={url.video} poster={url.poster} origin={watch.origin}
        detached={!tour.following} onFollow={tour.follow} onCue={tour.onCue} onTick={tour.onTick} onClose={stop} />}
    </div>
  );
}

const length = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const state = (i: number, step: number) => (step < 0 || i > step ? undefined : i === step ? 'now' : 'done');

/** Text whose [[phrases]] get selected one by one, like someone dragging a cursor over them. */
function Phrases({ text, step, from = 0 }: { text: string; step: number; from?: number }) {
  return markPhrases(text).split(/\[\[|\]\]/).map((t, i) => (i % 2 ? <span key={i} className="sel" data-s={state(from + (i - 1) / 2, step)}>{t}</span> : t));
}

const Mark = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L21 21L12 16.5L3 21Z" fill="currentColor" /></svg>;
const GitHub = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>;
const LinkedIn = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="3" fill="#2a6fb5" /><path fill="#fff" d="M4 9.200h3.200V20H4zM5.600 4a1.850 1.850 0 110 3.700 1.850 1.850 0 010-3.700zM9.300 9.200h3v1.500c.5-.9 1.600-1.800 3.300-1.800 3.400 0 4 2.200 4 5V20h-3.200v-5.400c0-1.300 0-2.900-1.800-2.900s-2.100 1.400-2.100 2.800V20H9.300z" /></svg>;
const Verified = () => <svg className="verified" viewBox="0 0 24 24" aria-label="Verified"><path fill="#3a84e9" d="M12 1l2.6 2 3.3-.3 1.2 3 2.9 1.6-.6 3.2L23 13l-2 2.6.2 3.3-3.1 1.1-1.7 2.8-3.2-.7L10.400 23.500l-2.500-2.200-3.300 0-.9-3.200L1 16.200l.9-3.200L1 9.800l2.700-1.900.9-3.200 3.300 0L10.400 2.400Z" /><path d="M7.500 12.300l3 3 6-6.300" fill="none" stroke="#0e0e0e" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Spark = () => <svg className="spark" viewBox="0 0 60 60" aria-hidden="true"><path fill="#cda53a" d="M24 8Q27 30 47 34Q27 38 24 58Q21 38 1 34Q21 30 24 8ZM48 2Q49.500 11 58 13Q49.500 15 48 24Q46.500 15 38 13Q46.500 11 48 2ZM50 42Q51 49 58 50.500Q51 52 50 59Q49 52 42 50.500Q49 49 50 42Z" /></svg>;
