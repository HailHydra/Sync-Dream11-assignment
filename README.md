`# SYNC — Sports Intelligence Demo

A mobile-first sports companion demo with a red, image-led interface. The first screen ranks suspenseful matches by a demo tension score. Opening a match leads to stream connection and then catch-up features.

## Run

Requires Node.js 20.11+.

```powershell
cd 'dream11 assignment/app'
npm.cmd install
npm.cmd run dev
```

Open `http://127.0.0.1:5173`. The dev server watches the source files and rebuilds when they change. To produce a static bundle, run `npm.cmd run build`; the output is in `dist/`. Run `npm.cmd run preview` to serve that bundle at `http://127.0.0.1:4173`.

First-time visitors start on the Sign-In / Demo Sign-In screen (`/`), where they can either sign in with their name, sports, favorite teams, and catch-up language or click **Use Demo Sign In** to open a curated dashboard immediately. Preferences can also be adjusted anytime in **Your profile** or via `http://127.0.0.1:5173/?signup=1`.

The build uses `esbuild-wasm` and a small Node server. It avoids native Rollup binaries, which are blocked by Application Control on the supplied Windows machine.

## Demo flow

1. Browse large match cards with sport photography, high-suspense labels and tension scores. Fixtures, scores and tension values are clearly marked as simulated.
2. Open **Sports** to see a dedicated directory of all 15 sports. Each has match data grouped by its own competition categories, such as T20 and Test cricket or NBA and EuroLeague basketball.
3. Open a fixture to reach the broadcast connection step. Open a stream in another tab, then share that tab's audio with the agent.
4. After capture begins, choose a missed time window, recap length and language. Spoken moments and catch-ups come from the captured commentary.
5. If a stream is unavailable, choose **Preview this match's sample feed** to see a labeled simulated event.
6. Optionally set up a profile with a display name, any of the 15 sports, favorites and a language preference.

## Watch rooms

Open a fixture and choose **Create a room**. Copy its invite link, open it in another browser or tab, enter a name and choose **Join room**. Up to eight people can chat, react, join optional voice and share match moments. Everyone watches their own authorized broadcast. The room itself works without a Groq key; the latest stream agent moment can be posted to its shared timeline when analysis is running.

Rooms use the local Node server for presence, chat, reactions, shared moments and WebRTC voice signaling. Room events arrive through Server-Sent Events. Voice asks for microphone permission and requires HTTPS or localhost. It can fail on restrictive networks because this demo has a STUN server but no TURN relay.

Room state lives in server memory and resets when the server restarts. Invite links made on `127.0.0.1` work only on the same computer. Deploy the app and server at a reachable HTTPS address to invite friends on other devices. A production version also needs durable room storage, authentication, moderation and a TURN service. This demo does not relay or rebroadcast sports video, and subscription billing is not connected.

## Live stream agent demo

Set `GROQ_API_KEY` in the server environment and restart `npm.cmd run dev`. Open a match, paste a stream URL and choose **Open**, then choose **Start agent from tab** and select the stream's browser tab with **Share tab audio** enabled. The browser asks for permission. The agent records short audio segments, transcribes the commentary, extracts moments tied to exact transcript quotes, and can create a catch-up for the selected time window and language. A microphone or an uploaded clip can be used instead.

The URL field opens the stream for the user; it does not ingest a URL by itself. The agent uses captured audio, not video frames or an official score feed. The broadcast needs audible commentary for useful results. Stream transcription and recap requests are sent to Groq through the local server; the key stays server-side. Sample fixture browsing works without a key.

Preferences and the display name are stored in browser local storage. The optional profile journey does not create a real account or ask for a password.

## How the data works

The 32 fixtures in `src/liveFeed.ts` are simulated examples across 15 sports. Every sport has at least two internal competition groups. Demo tension scores rank the fixtures and their match situations explain the ratings. The optional live stream agent uses a server-side Groq key to transcribe shared-tab audio and generate evidence-linked moments and recaps. The earlier deterministic tension model remains in `src/domain.ts` as a separate demo engine.

This is a working assignment MVP. A production implementation would replace the local provider with licensed sports feeds, add durable persistence, and verify stream-derived events against a trusted score source. Push notifications are outside this demo.

## Verification

`npm.cmd test` includes room API checks for joining, chat, live events and voice signal relay. `node scripts/mobile-check.mjs` also creates a room and checks the room interface at 280px, 320px, 375px and 430px. Set `SYNC_CHECK_URL` to check a preview server instead of the default dev server.

`npm.cmd run build` passes, including TypeScript checking. `npm.cmd test` passes the stream API tests, including rejection of moments without exact transcript evidence. Desktop, mobile and match connection screens were reviewed with headless browser captures. The 15 sports photos in `public/images/` were generated for this demo.

`node scripts/mobile-check.mjs` uses headless Chrome to check the home, Sports, match and profile views at 280px, 320px, 375px and 430px, including horizontal overflow and navigation. On phones, featured match cards stack vertically and the Sports directory uses full-width rows. Sports symbols use [Pictogrammers Material Design Icons](https://pictogrammers.com/library/mdi/category/sport/) through `@mdi/js` (Apache 2.0).
