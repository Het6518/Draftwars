# Draft Wars

A private multiplayer ₹20 auction game. No sign-in, emojis, or icon libraries. React / Vite / Tailwind frontend, Express / Socket.IO authoritative server, optional Prisma / PostgreSQL persistence.

## Run locally

Requires Node.js 20.19+ (Node 22 recommended).

```sh
npm install
npm install --prefix frontend
npm install --prefix backend
npm run dev
```

Open http://localhost:5173. Create a room, share its six-character code, and join from other browsers. Each participant marks themselves ready; the host starts. For an immediate solo trial, choose **Try a practice draft** on the home page. Practice opponents bid and vote automatically.

Frontend and backend can also run separately with `npm run dev` in their own folders. Build the frontend with `npm run build`. Run engine tests with `npm test`.

## Persistent rooms

Without configuration, the application works in memory and server restarts clear rooms. To retain rooms, copy backend/.env.example to backend/.env, set DATABASE_URL to your PostgreSQL database, then run:

```sh
cd backend
npx prisma generate
npm run db:push
npm run db:seed
npm run dev
```

State is stored as an atomic RoomSnapshot JSON record after every accepted action. Writes are queued in order; startup restores snapshots before accepting connections. This deliberately uses a snapshot model rather than the larger normalized schema in the brief, keeping auction recovery consistent. Categories and cards also have seeded relational tables. Use a single server process; multiple instances would need shared transactional coordination and a Socket.IO adapter.

## Gameplay

2–6 players, ₹20 each, exactly four picks. Fourteen curated categories (food, cars, movies, football, dream home, holiday, cartoons, superheroes, Indian food, Bollywood, cricket, India getaways, animals, gaming), each with at least 24 unique cards; 354 cards in total. Host can choose a category or select random. Turns rotate between auctions. Integer bids must exceed the current bid and leave ₹1 per remaining slot. Passing eliminates a participant for that auction. Full collections skip further auctions. Players cast one irrevocable vote for another collection. Results are revealed only after all participants vote; ties share the win. Host can replay in the same room.

Guest identities use random per-room capabilities saved in sessionStorage. These are connection credentials, not accounts. Reconnecting the same tab restores its seat; duplicate socket sessions are replaced. A connected participant inherits hosting when the host disconnects. Disconnected auction players automatically act as passes (or make the ₹1 opening bid); they can return to their seat. Disconnected voters must reconnect to cast their vote. Inactive rooms expire after 24 hours.

## Configuration / deployment

Backend: PORT, FRONTEND_ORIGIN, optional DATABASE_URL. Frontend: VITE_API_URL and VITE_SOCKET_URL when deployed on separate origins. Vite proxies `/api` and `/socket.io` locally. In production serve frontend/dist through your web server with SPA fallback and proxy both paths to the backend. Use HTTPS to protect guest credentials.

Draft images are mapped by exact Wikipedia subject and cached in frontend/public/cards. Movie cards use their film posters; places, food, cars, home features, and footballers use their corresponding subject images. Attribution/source links are recorded in backend/src/services/catalog-images.json and linked from the auction stage. If an image fails, the UI shows the actual subject name rather than a substitute image. The landing hero still uses two Unsplash photographs. Fonts load from Google Fonts with local fallbacks. No payments or real-money wagers are involved.

## API / architecture

REST endpoints: GET /api/categories, POST /api/rooms, POST /api/rooms/:code/join, GET /api/rooms/:code. Socket `attach` accepts the guest room credential, `identity` returns the public seat, `state` broadcasts a sanitized snapshot. `action` accepts ready, category, start, bid, pass, vote and replay, with acknowledgements containing errors or success. Collections and results are included in room state. Sensitive votes and the deck are never broadcast. Domain rules live in backend/src/services/engine.js separately from transport handlers.

Known limitation: an entirely passed auction places that card at the back of the deck to guarantee enough picks remain; a future version can use a larger reserve pool to avoid re-presenting unsold cards. This differs from the brief’s strict no-repeat requirement. No timed vote closure is implemented.

Dependency check: `npm audit fix` currently leaves three high-severity findings in the Prisma development-tool dependency chain (`deepmerge-ts` recursive-object stack exhaustion). The automatic compatible fix did not resolve them. Review before production deployment. Neon PostgreSQL was connected and seeded successfully with 14 categories and 354 cards. The connection is stored only in ignored backend/.env.


## Revised interface

Warm paper surfaces and dark, bold type replace low-contrast small labels. Rounded cards, panels, controls and collection slots soften the layout. The desktop auction fills the viewport with a wide subject image, bidding controls alongside it and all players below. A full-screen button expands the table. Small screens stack the stage above two-column player panels.

Catalog maintenance: run node scripts/fetch-images.js from backend to resolve missing subject images, then node scripts/cache-remote-images.js to cache remaining remote URLs, and npm run db:seed to update PostgreSQL. Catalog tests verify that all 354 cards have local image files and source attribution.


The home catalog and lobby include a theme search. India-focused drafts include Indian food, Bollywood, cricket and India getaways; cartoons, superheroes, animals and gaming broaden the collection. Each new draft has 24 picks, enough for six players.

