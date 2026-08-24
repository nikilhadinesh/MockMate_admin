# MockMate Robot — Software Build

Machi idha `mockmate-admin` project oda root la merge pandra maadhiri drop pannikko. Folder structure `app/`, `lib/` project structure ah match aagum.

## Files delivered

| File | Purpose |
|---|---|
| `app/api/robot/start-session/route.ts` | Session create + robot greeting |
| `app/api/robot/submit-answer/route.ts` | Answer ingestion loop (audio/text) |
| `app/api/robot/analyze-session/route.ts` | Groq-based scoring + verdict |
| `app/api/robot/sessions/route.ts` | *(bonus)* list all sessions — needed by history page |
| `app/api/robot/sessions/[id]/override/route.ts` | *(bonus)* manual verdict override + resend |
| `lib/email.ts` | Nodemailer selected/rejected email templates |
| `lib/robot.ts` | *(bonus)* HTTP helper for talking to the Pi (`/speak`, `/led`, `/head-move`) |
| `lib/groq-client.ts` | *(bonus)* shared Groq text-gen + Whisper STT + JSON parse helper |
| `app/dashboard/robot-interview/page.tsx` | Intake form |
| `app/dashboard/robot-interview/history/page.tsx` | Session history + review + override UI |
| `pi-robot-server/app.py` | Pi-side Flask reference server |
| `pi-robot-server/requirements.txt` | Pi dependencies |
| `.env.example` | All new env vars documented |

## Setup steps

1. **Install new deps** in `mockmate-admin`:
   ```bash
   npm install nodemailer
   npm install -D @types/nodemailer
   ```
2. Copy `.env.example` vars into your real `.env.local` and fill in `ROBOT_PI_URL`, `SMTP_*`.
3. Copy `pi-robot-server/` to the Raspberry Pi, `pip3 install -r requirements.txt`, run `python3 app.py`.
4. On the Pi, set `LAPTOP_SUBMIT_ANSWER_URL` env var to your laptop's IP (e.g. `http://192.168.1.100:3000/api/robot/submit-answer`).
5. Test the flow: `/dashboard/robot-interview` → fill form → submit → robot should speak the greeting and LED should turn green.

## Notes / assumptions (please review, machi)

- **Whisper STT**: I wired `groqTranscribeAudio` in `lib/groq-client.ts` via a direct REST call to Groq's `audio/transcriptions` endpoint (`whisper-large-v3-turbo`), since the `ai` SDK doesn't have a clean built-in wrapper for this. Double-check the model name is still current on Groq's side.
- **Analyze trigger**: `submit-answer` calls `analyze-session` internally via `fetch` to its own route (not a direct function import) to keep them decoupled — works fine on Vercel/Node but means one extra network hop. If preferred, I can refactor `analyze-session`'s logic into a shared function both routes import directly.
- **Pi hardware fallback**: `app.py` simulates LED/servo/audio (console logs only) if the hardware libraries aren't available, so you can test the HTTP contract on a regular laptop before flashing the actual Pi Zero 2 W.
- **History/override routes** weren't in the original deliverables list but the history page needs them to function, so I added them as a natural extension — flag if you want them left out.

Ready for you to test end-to-end and gimme feedback, adjust pannalam.
