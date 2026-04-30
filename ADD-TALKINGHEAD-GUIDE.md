# Sam Guide Button + Talking-Head Video + AWS Polly (Implementation Plan)

## Goal
Add a **fixed** (not scrolling) circular button at the **top-right** of the first input page (`PromptMaker.js`). The button opens a “Sam”- SYMBIOTIC AI MENTOR guide panel containing a **looping talking-head MP4** that only plays while **Polly-generated speech audio** is playing.

Button label (two lines):
- `Sam`
- `(your guide)`

## UX Summary
- **Button**: 100px diameter circle, `position: fixed`, `top/right` offsets, **very high z-index**.
- **On click**: open a modal/dialog (or popover).
- **Video**: smartly dressed woman, 20s/30s, mouthing speech. MP4 is **muted** and **loops**.
- **Audio**: generated from a hard-coded script string via existing **AWS Polly** integration.
- **Sync**:
  - When audio starts playing: `video.play()` and keep looping.
  - When audio pauses/ends: `video.pause()` (optionally reset `currentTime=0`).
- Later: swap the script string based on workflow stage.

## Assets
Create a small bank of short (5–12s) muted talking-head clips.
Place them in `/public/sam/` (or serve from S3/CloudFront) e.g.
- `/sam/sam_01.mp4`
- `/sam/sam_02.mp4`
- `/sam/sam_03.mp4`

Pick one per workflow stage or randomize on open.

Recommended licensed sources:
- Pond5 / Storyblocks / Envato Elements / Shutterstock
(look for “woman talking to camera”, “female presenter”, “talking head”)

## Implementation Outline (React)

### 1) Add UI: fixed circular button
- Add a `<button>` near the top-level return of `PromptMaker`.
- Style:
  - `position: fixed`
  - `top: 20px; right: 20px`
  - `width/height: 100px`
  - `borderRadius: 9999px`
  - `zIndex: 99999`
  - center text, two lines

### 2) Add state + refs
Add:
- `const [samOpen, setSamOpen] = useState(false);`
- `const [samSpeaking, setSamSpeaking] = useState(false);`
- `const [samScript, setSamScript] = useState("...hard-coded...");`
- `const [samVideoSrc, setSamVideoSrc] = useState("/sam/sam_01.mp4");`
- `const audioRef = useRef(null);`
- `const videoRef = useRef(null);`

Optional:
- cache audio by script: `const audioCacheRef = useRef(new Map());`

### 3) Create a “Sam dialog”
Use your existing MUI `Dialog` approach:
- Contains `<video ref={videoRef} src={samVideoSrc} muted loop playsInline />`
- Add “Play” button or auto-play voice on open.

Important:
- Ensure video is **paused by default** until audio plays.

### 4) Wire Polly audio generation
Assumption: you already have a function that returns audio (URL or Blob).

Pseudo:
- `async function speakSam(text) {`
  - if cached: reuse
  - else call Polly, get audio source (URL/Blob)
  - create or update an `<audio>` element
  - attach listeners:
    - `onplay`: set `samSpeaking=true`, `video.play()`
    - `onpause/onended`: set `samSpeaking=false`, `video.pause()`
  - `audio.play()`
- `}`

If you get a Blob/ArrayBuffer:
- `const url = URL.createObjectURL(blob);`
- remember to `URL.revokeObjectURL(url)` when replacing.

### 5) Pause/cleanup on close
On dialog close:
- pause audio + video
- set `samSpeaking=false`
- optionally reset `video.currentTime=0`

### 6) Workflow integration (later)
Replace `samScript` with a value computed from the workflow step:
- `const scriptByStep = { step1: "...", step2: "..." }`
- `setSamScript(scriptByStep[currentStep])`

## Acceptance Criteria
- Circular “Sam (your guide)” button is always visible, top-right, does not scroll.
- Clicking opens a dialog with the talking-head video (muted).
- Clicking “Speak” (or auto-speak on open) triggers Polly speech.
- While speech plays: video plays (looping).
- When speech ends: video pauses immediately.
- Script is a single hard-coded string for now.

## Notes
- Use `position: fixed` (absolute would scroll with page).
- Video loops; audio does not loop (unless explicitly desired later).
- Consider caching Polly audio per script to avoid repeated API calls.


