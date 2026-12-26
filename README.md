# SyncUp video resume

Profile page demo plus the video resume studio.

    npm install
    npm run dev

## Put it in the real app

Copy `src/video-resume/` and install `@mediapipe/tasks-vision` and `lucide-react`.
Serve the files that `npm run assets` copies at `/mediapipe`. In Next.js, render it from a client component.

    <VideoResumeStudio profile={{ name, role }} guide={guide} target={() => introCardRef.current} onSave={upload} onClose={close} />

- `onSave` receives `{ blob, poster, duration, chapters }`. Store `chapters` (plain JSON) with the video: it says which part of the profile each answer is about. The demo stores it in IndexedDB; swap in your upload endpoint (`save` in `ProfilePage.tsx`).
- `buildGuide(facts)` in `data/questions.ts` writes the questions from a person's about text, skills, roles, projects and education. No AI. Pass the result as `guide`. Item ids must match the ids on the page.
- Backgrounds, stickers and looks are in `data/`. All artwork is original SVG or canvas drawing.
- The two models (about 480 KB) load from Google's CDN. Change `MODELS` in `engine/vision.ts` to self-host them.
- Export encodes with WebCodecs through `mediabunny` (MPL-2.0), and starts in the background while the editor is idle. Browsers without H.264/AAC encoding record in real time instead.
- `ResumePlayer` plays the result: full screen first, then as a circle beside the profile. It calls `onCue(chapter)` when the answer changes. `profile/useTour.ts` turns that into scrolling and highlights.
- Each prompt has a `focus` such as `experience:syncup`, matching the element id `p-experience-syncup`. `[[Brackets]]` in `profile/<person>/index.ts` mark the phrases that get selected.
- Pressing Next point while recording stores the moment (`cues`), and highlights follow it. Without it they spread evenly over the answer. They don't listen to the words.
- Text without `[[marks]]` gets its key phrases picked automatically (`markPhrases`).
- The camera needs HTTPS or localhost.

## Profiles

Each person is one folder in `src/profile/` that exports a `ProfileData` (see `src/profile/types.ts`): `kushagra` at `/`, `ayush` at `/ayush`. To add one, create the folder, add it to the list in `src/main.tsx` and add its address to `vercel.json`. Videos are saved separately for each profile.
