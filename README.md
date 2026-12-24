# SyncUp video resume

Profile page demo plus the video resume studio.

    npm install
    npm run dev

## Put it in the real app

Copy `src/video-resume/` and install `@mediapipe/tasks-vision` and `lucide-react`.
Serve the files that `npm run assets` copies at `/mediapipe`. In Next.js, render it from a client component.

    <VideoResumeStudio profile={{ name, role }} target={() => introCardRef.current} onSave={upload} onClose={close} />

- `onSave` receives `{ blob, poster, duration }`. The demo stores it in IndexedDB; swap in your upload endpoint (`save` in `ProfilePage.tsx`).
- Questions are in `data/questions.ts`. Two are written for Kushagra's profile, so generate them per user in production.
- Backgrounds, stickers and looks are in `data/`. All artwork is original SVG or canvas drawing.
- The two models (about 480 KB) load from Google's CDN. Change `MODELS` in `engine/vision.ts` to self-host them.
- The camera needs HTTPS or localhost.
