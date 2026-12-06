# Alphabet Rush

**Think Fast. Type Faster. Win Together.**

A real-time multiplayer word game for phones, tablets and desktops. Each round every player gets the same random letter and races to fill six categories (Name, Place, Flower, Food, Animal, Thing). There are 10 rounds per game and two modes:

- **Classic Mode 🎮**: 2–10 players, competitive, with a standard leaderboard.
- **Couple Mode ❤**: exactly 2 players, with a romantic theme, live heart progress, love messages and a special couple winner screen. See [Couple Mode](#couple-mode-) below.

| Layer | Tech |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, Framer Motion, Lucide icons |
| Backend | Node.js 22, Express 5, Socket.IO 4 |
| Database | Neon PostgreSQL (free tier) via Prisma 7 (`@prisma/adapter-pg`) |
| Deploy | One Docker container on a Koyeb Web Service (free tier) |

No Redis, no paid APIs, no file storage. Sounds are generated in the browser with the Web Audio API, and avatars are emoji.

---

## Features

- **Rooms**: create or join a room with a 6-character code (private rooms only). The lobby shows names, avatars, online status and the host. The host can start the game, kick players or close the room, and anyone can leave. If the host leaves, another player becomes host.
- **Gameplay**: the server picks a letter for each round (never repeated within a game). There is a 3-second "get ready" countdown, then a 60-second round. The timer runs on the server and is pushed to clients every second. The six inputs have icons, a hint while you type, and focus animations. A sticky **SUBMIT** button locks your answers, records the server-side submission time and blocks duplicate submissions.
- **Live leaderboard**: shows who is typing, who has submitted, in what order and how fast. The fastest player is highlighted.
- **Round results**: shows every answer with ✓/✗. The host can tap any answer to reject it (or restore it), and scores recalculate instantly. The next round starts automatically after 20 seconds, or when the host taps *Next round*.
- **Final results**: the winner spotlight (or a tie), gold/silver/bronze leaderboard, total points, correct answers, speed bonuses, rounds won, a round-by-round table, every answer, confetti, plus *Play Again* and *Return to Lobby*.
- **Game history**: finished games are saved in Postgres. You can see the games you played on this device or search by room code, then open any game for the full breakdown.
- **Reconnection**: refreshing the page, switching apps or losing network puts you back in the same seat, with any answers you had typed so far (they are saved as drafts). Other players get "disconnected" and "reconnected" notices.
- **UX**: no sign-up, random default avatar (16 to choose from), sound effects with a mute button, toast notifications and custom modals (no `alert()` or `confirm()`), and a mobile-first layout that respects iPhone safe areas.

### Scoring (computed only on the server)

- **10 points** per valid answer (max 60 per round). An answer is valid if it is not empty, has at least 2 characters and starts with the round letter. Case and extra spaces are ignored (`"  bAGEL "` is fine for B). Accented letters count (É matches E).
- **Speed bonus**: the 1st, 2nd and 3rd *complete and fully valid* submissions get **+10 / +5 / +3**.
- **Round winner**: the first valid submission. If nobody has one, the round has no winner.
- **Host review**: rejected answers score 0. If that makes a submission no longer fully valid, its speed bonus and the round win pass to the next player.
- Answers you typed but didn't submit before the timer ran out still earn points for valid answers, but no speed bonus.
- **Final winner**: highest total after 10 rounds. Equal totals are declared a tie.
- If players leave until fewer than 2 remain, the game ends early and shows results for the rounds played.

---

## Couple Mode ❤

A private word duel for two people. It uses the same server, Socket.IO connection, database and scoring rules as Classic Mode, and Classic Mode is unchanged.

**How to play**

1. On the home page, tap the **Couple Mode ❤** card, then **CREATE ROOM** (or **PLAY NOW ❤**). Enter your name, pick an avatar and tap **Create Couple Room ❤**.
2. Share the 6-character code. **Invite partner** opens your phone's share sheet with *"Someone special is waiting for you ❤"* and a join link.
3. Your partner opens the link (or **JOIN ROOM** and types the code). The join screen shows the invitation with your avatar. A third person is refused: *"This Couple Room already has two players ❤"*.
4. The room creator (Player 1, the host) taps **Start Game ❤** once both of you are online.

**Gameplay**

- 10 rounds with a new random letter each round (never repeated in a game). Both players get the same letter.
- **No timers.** A Couple round has no countdown: it ends when **both** partners have submitted. If one partner is offline, the round ends when the partner who is online submits. Between rounds there is no auto-advance either: either partner taps **Next round** when you're both ready. There is no 3-2-1 intro either: the letter appears and you can start typing right away. Classic Mode keeps its 3-2-1 intro, 60-second rounds and 20-second review.
- The layout has Couple Mode branding and the round number at the top, a large glowing letter in the middle, then the six answers and **SUBMIT**. A bar fixed at the bottom shows both players' **live heart progress** (❤❤❤🤍🤍🤍 = 3 of 6 answers look complete) and scores. Your own hearts update as you type. Your partner's come from the server, which only shares how many answers are complete, never the words.
- Scoring is identical to Classic: 10 points per valid answer and a speed bonus of +10 / +5 for the first and second complete, valid submissions. The first valid submission wins the round. Duplicate submissions are rejected.

**After each round**

- A heart animation highlights the round winner's avatar, with a cute winner banner (or "No winner this round").
- A random **love message** chosen by the server, so you both see the same one. It matches whether the round had a winner, e.g. *"You're my favourite teammate ❤"*, *"Love is competitive sometimes! 😂"*.
- Both players' answers side by side with ✓/✗, the points earned and submission times. The host can tap an answer to reject or restore it.
- The **couple scoreboard**: total points, rounds won, correct answers and speed bonuses for each partner.

**Final results**

| Outcome | Title | Message |
| --- | --- | --- |
| Player 1 (room creator) wins | 🏆 THE WORD CHAMPION ❤ | "Congratulations! You defeated your favourite person!" |
| Player 2 wins | 🏆 THE WORD CHAMPION ❤ | "Looks like love wasn't enough to beat those typing skills!" |
| Equal scores | 💕 PERFECT MATCH! | "Neither of you lost. You're a perfect match!" |

The final screen shows both avatars, final scores, rounds won, correct answers, a winner animation, confetti and floating hearts, plus the round-by-round breakdown and every answer.

- **PLAY AGAIN ❤**: the host starts a rematch immediately. The partner's button asks the host for one.
- **BACK TO HOME**: leaves the room and returns to the home page.

**History**

Couple matches are stored in Neon (`Game.mode = COUPLE`). On the **Game history** page, use the **Couple ❤** filter to see previous matches with both partners' scores, the date and the winner (or perfect match). Open one for the couple results screen and the round-by-round results.

**Reconnection**: refreshing, switching apps or a network drop keeps your seat, the round and the answers you had typed. Your partner sees you as offline until you are back.

---

## Project structure

```
alphabet-rush/
├── Dockerfile               # Single production image (frontend build + backend)
├── .env.example
├── package.json             # Convenience scripts for the whole repo
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma    # Users, Rooms, Players, Games, Rounds, Answers, GameResults
│   │   └── migrations/      # Prisma SQL migrations (init, couple_mode)
│   ├── prisma.config.js     # Prisma 7 config (reads DATABASE_URL)
│   ├── src/
│   │   ├── index.js         # HTTP + Socket.IO server, graceful shutdown
│   │   ├── app.js           # Express app, static React build, SPA fallback
│   │   ├── config/          # Environment variables
│   │   ├── db/              # Prisma client + per-room background write queue
│   │   ├── models/          # Database models / queries
│   │   ├── game/            # Game logic: Room, RoomManager, scoring, letters
│   │   ├── socket/          # Socket.IO setup, zod schemas, rate limiting, handlers/
│   │   ├── middleware/      # Security headers, CORS, rate limit, errors
│   │   ├── routes/          # /healthz, /api/health, /api/games, /api/rooms
│   │   └── utils/           # Sanitizing, room codes, ids, logger
│   └── tests/               # Unit tests + multi-client Socket.IO end-to-end tests
└── frontend/
    ├── index.html
    ├── vite.config.js       # Dev proxy to the backend (same origin as production)
    └── src/
        ├── pages/           # Landing, Play (create/join), Lobby, Gameplay, Round results,
        │   │                # Final results, History, Game detail
        │   └── couple/      # Couple Mode lobby, gameplay, round results, final results
        ├── components/      # ui/ (Button, Modal, Avatar…), game/, layout/
        ├── context/         # Game (socket state), Toasts, Sound
        ├── hooks/           # Countdown, confetti, media query
        ├── lib/             # Socket client, REST client, sound synth
        └── utils/           # Avatars, categories, storage, formatting
```

### How it works

- Live game state lives **in memory** on the single server instance and is **written to Postgres in the background**, in order, for each room. A slow Neon cold start therefore never stalls a round timer. Failed writes are retried.
- Every client action is a Socket.IO event with an acknowledgement. Payloads are validated with zod, rate limited per connection and checked against the game rules on the server. Clients never send scores, times or order.
- Reconnect tokens are random 192-bit values kept only in server memory and in the player's `localStorage`.
- Because rooms are in memory, a server restart or redeploy ends the games in progress. Players see a "server restarting" notice, and unfinished games are marked `ABANDONED` on the next boot. Finished games stay in the database.

---

## 1. Local installation

Requirements: **Node.js 20.19+** (22 LTS recommended) and a PostgreSQL database (Neon, or a local Postgres for development).

```bash
git clone <your-repo-url> alphabet-rush
cd alphabet-rush
npm run install:all          # installs backend + frontend (also runs `prisma generate`)
cp .env.example backend/.env # then edit backend/.env
```

## 2. Neon database setup

1. Create a free account at <https://neon.tech> and create a **project** (choose the region closest to your Koyeb region, e.g. Frankfurt or Washington).
2. In the project dashboard click **Connect**. Copy the connection string with **"Connection pooling" enabled**. It contains `-pooler` in the host. Use it as `DATABASE_URL`.
3. Optionally, turn pooling off and copy the **direct** connection string as `DIRECT_DATABASE_URL`. Prisma migrations then use the direct connection, which is the most reliable option.
4. Keep `?sslmode=require` at the end of both URLs.

Example:

```
DATABASE_URL=postgresql://neondb_owner:xxxx@ep-cool-name-123456-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
DIRECT_DATABASE_URL=postgresql://neondb_owner:xxxx@ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

The app uses a pool of at most 5 connections, which fits comfortably in Neon's free tier.

## 3. Environment variables

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | `postgresql://…-pooler…/neondb?sslmode=require` | Neon connection used by the app |
| `DIRECT_DATABASE_URL` | no | `postgresql://…/neondb?sslmode=require` | Used by Prisma migrations if set |
| `PORT` | no | `8000` | HTTP + Socket.IO port |
| `CLIENT_URL` | prod | `https://alphabet-rush-you.koyeb.app` | Allowed browser origin(s), comma separated |
| `NODE_ENV` | prod | `production` | Turns on production behaviour |
| `TRUST_PROXY` | no | `1` | Proxies in front of the app (Koyeb = 1) |

Secrets only ever live on the server. The frontend never receives database credentials.

## 4. Database migrations

```bash
cd backend
npx prisma migrate deploy      # apply the included migrations (production / Neon)
npx prisma migrate dev         # during development, after editing schema.prisma
npx prisma studio              # optional: browse the data
```

Root shortcuts: `npm run db:deploy`, `npm run db:migrate`. The Docker image runs `prisma migrate deploy` automatically on every start.

## 5. Local development

Run the backend and the frontend in two terminals:

```bash
npm run dev:backend    # http://localhost:8000 (API + Socket.IO, auto-restart)
npm run dev:frontend   # http://localhost:5173 (Vite, proxies /api and /socket.io to :8000)
```

Open <http://localhost:5173>. To play against yourself, open a second browser or a private window. To test on your phone on the same Wi-Fi, open `http://<your-computer-ip>:5173`.

Production-like run on one port:

```bash
npm run build                                   # builds frontend/dist
NODE_ENV=production npm --prefix backend start  # serves the app at http://localhost:8000
```

### Tests

```bash
npm test
```

This runs:

- **Unit tests**: scoring, validation, case and space handling, speed bonuses, host invalidation, ties, unique letters, room codes and usernames.
- **Multiplayer end-to-end tests**: these start the real server and connect several real Socket.IO clients (shortened timers via `ROUND_DURATION_MS`, `COUNTDOWN_MS`, `REVIEW_MS`). They cover room create/join/validation, the 10-player limit, kick, leave, close, host transfer and host-only permissions. They also play a **complete 10-round game** with simultaneous submissions, duplicate-submit rejection, a timeout round, host review, a mid-round disconnect + resume (with the draft restored), and a rematch. Finally they check every round, answer and result in Postgres and through the history API.
- **Couple Mode tests**: the exactly-two-players limit (a third player is refused), host-only start, invitation info, that rounds and reviews never end on a timer (and either partner can continue), and a full 10-round couple game. That game checks identical letters, live heart progress, love messages, scoring and round winners, a reconnect mid-round, `COUPLE` rows in Postgres, history filtering by mode, a rematch and a tie ("perfect match").

The tests need a database in `backend/.env` (they create rows; use a dev database, not production).

## 6. Deploying to Koyeb (free tier)

The app deploys as **one Koyeb Web Service**. Express serves the React build, the REST API and Socket.IO on the same port, behind Koyeb's HTTPS proxy (WebSockets are supported).

1. Push this project to a GitHub repository.
2. Create the Neon database (section 2).
3. In the Koyeb dashboard: **Create Service → Web Service → GitHub**, then pick the repository and branch.
4. **Builder**: choose **Dockerfile** (path `Dockerfile`, build context `/`).
5. **Instance**: the *Free* instance type, in a region close to your Neon region.
6. **Environment variables** (use *Secret* for the database URLs):
   - `DATABASE_URL` = your Neon pooled URL
   - `DIRECT_DATABASE_URL` = your Neon direct URL (optional)
   - `NODE_ENV` = `production`
   - `PORT` = `8000`
   - `CLIENT_URL` = `https://<your-app-name>-<your-org>.koyeb.app`. You can add this after the first deploy, once you know the URL. While it is empty, the server accepts any origin.
7. **Ports**: expose port `8000`, protocol HTTP, route `/`.
8. **Health check**: HTTP, path `/healthz`, port `8000`.
9. Click **Deploy**. On start the container applies the Prisma migrations and then starts the server. Open the `*.koyeb.app` URL and share room codes with friends on any device.

Notes for the free tier:

- Run **one instance**. Rooms live in memory, so don't scale to multiple instances (that would need a shared adapter such as Redis, which this project avoids on purpose).
- A free instance may scale to zero when idle. The first visit after that takes a few seconds to wake it, and Neon may also need a moment. `/healthz` never touches the database, so health checks stay green.
- Redeploys restart the server and end games in progress (finished games are kept).

### Docker (any host)

```bash
docker build -t alphabet-rush .
docker run -p 8000:8000 --env-file backend/.env -e NODE_ENV=production alphabet-rush
```

---

## Security

- Every socket event is validated with **zod** (strict schemas, size limits) and checked against game rules on the server.
- Usernames and answers are sanitized: Unicode NFKC normalization, removal of control, zero-width and HTML-significant characters, and length limits. React escapes all output.
- Room codes are validated against the code alphabet before any lookup.
- Rate limiting: a token bucket per socket for game events (stricter for drafts), per-IP limits on room creation and joins, a per-IP connection cap, and `express-rate-limit` on `/api`.
- Duplicate submissions are rejected. Submission order and times come from the server clock.
- Only the host can start the game, review answers, kick players or close the room. Kicked users cannot rejoin that room.
- Helmet security headers with a strict Content-Security-Policy, CORS restricted to `CLIENT_URL` in production, `trust proxy` for Koyeb, and a 16 KB Socket.IO message cap.
- Secrets come only from environment variables (`.env` is git-ignored and docker-ignored).

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/healthz` | Liveness check, always `200 {"status":"ok"}` |
| GET | `/api/health` | Database connectivity + live room counts |
| GET | `/api/rooms/:code` | Whether a room code exists (mode, status, player count, host for the invitation) |
| GET | `/api/games?userId=…[&mode=CLASSIC\|COUPLE]` | Finished games for an anonymous device user |
| GET | `/api/games?roomCode=…[&mode=…]` | Finished games played under a room code |
| GET | `/api/games/:id` | Full game: rankings, rounds, every answer |

Socket.IO events (client → server, all acknowledged): `room:create` (with `mode: "CLASSIC" | "COUPLE"`), `room:join`, `session:resume`, `room:leave`, `room:kick`, `room:close`, `game:start`, `game:draft`, `game:submit`, `game:review`, `game:continue`, `game:rematch`, `time:sync`.
Server → client: `room:state`, `round:tick`, `notify`, `room:kicked`, `room:closed`, `session:replaced`, `server:shutdown`.
