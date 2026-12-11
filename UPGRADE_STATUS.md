# SurpriseX — upgrade status

## Included in this archive
- Existing museum entrance and animated double-door experience.
- Four-wall memory gallery with a slow 360-degree room tour and up to 16 displayed photos.
- Two bundled clothed 3D character GLB assets (`public/models/casual-man.glb` and `public/models/casual-woman.glb`).
- Three.js scene, GLTFLoader, PBR-style materials, lighting, shadows, responsive resize and AnimationMixer.
- Idle, Walk, Kneel, Stand, Lift-style, Embrace and Kiss animation sequences with eased character approach.
- YES finale, congratulations screen, feedback interaction and Restart Story flow.
- Procedural Three.js clothed-character fallback if a GLB fails to load.
- Local Three.js serving through the installed npm dependency; no browser CDN dependency.
- Cloudinary-backed image uploads using either `CLOUDINARY_URL` or the three separate Cloudinary credentials; local filesystem fallback is development-only.
- Render Blueprint and deployment instructions.

## Important limitations
- The included 3D characters are stylized clothed models, not photorealistic scanned humans.
- Lift is an authored visual approximation, not a physically constrained two-character carry; the animations are keyframed rather than professional motion-capture data.
- Production requires valid MongoDB settings. Cloudinary is strongly recommended for persistent photo uploads on hosts with ephemeral filesystems.
- Manual UPI submission and admin review workflows are implemented. Live UPI transfers still require the operator to configure the correct UPI ID and manually confirm each transaction in their UPI/bank app. The project does not provide customer email/push notifications; admin alerts are in-dashboard/browser notifications while the admin panel is open.

## Admin panel and manual payment verification
- Admin UI is available at `/admin/`, with environment-configured email/password and signed HTTP-only admin session cookie.
- Admin can review pending payment requests, view receipt screenshots and UTRs, approve/reject with a reason, and receive in-dashboard/browser notifications while logged in.
- Templates are persisted in MongoDB and can be created, activated/deactivated, or deleted without deleting existing published surprise links.
- Customers submit UPI transaction reference and receipt; paid surprise creation is blocked until the matching browser owner key has an approved payment.
- Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` (32+ chars), `UPI_ID`, and `UPI_NAME` in deployment environment before enabling this flow.

## Google account sign-in and Cloudinary upload repair
- Added Google OAuth 2.0 Web Application sign-in with CSRF state validation, verified Google ID tokens, persistent Google account records, stable per-account owner keys and signed HTTP-only session cookies.
- Added `/api/auth/google`, `/api/auth/google/callback`, `/api/auth/me`, `/api/auth/logout` and `/api/auth/config` routes. The public sign-in button appears only after the Google OAuth environment variables and session secret are configured.
- Payment submissions, payment-status lookups and paid surprise ownership use the signed-in account owner key when a Google session is active; guest browser owner keys remain supported.
- Added Cloudinary URL parsing support, explicit upload-stream error handling, sanitized provider-specific errors and an upload configuration status endpoint.
- Added `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `USER_SESSION_SECRET` and optional `CLOUDINARY_URL` to `.env.example` and the Render Blueprint.
- Google sign-in setup: create a Web application OAuth client in Google Cloud Console; add `https://YOUR-DOMAIN/api/auth/google/callback` to Authorized redirect URIs; copy the client ID/secret into `.env` or Render. The callback URL must exactly match.

## Verification
- `npm run check` passes for server, API routes, all Mongoose models, admin auth, public/admin frontend scripts and 3D module syntax.
- Both bundled GLB files have valid GLB 2.0 headers, valid JSON chunks, 4-component quaternion rotations, visible mesh geometry, and animation clips.
- Added a runtime mesh/transform validation so malformed GLB assets fall back to built-in characters instead of falsely reporting that the characters are ready.
- Full browser/WebGL and live MongoDB/Cloudinary/payment tests could not be performed in this workspace. Dependency installation timed out and live database, Cloudinary, UPI and deployment credentials were not configured. ZIP integrity and required bundled asset paths were verified.


## Supplied proposal video integration
- Replaced the 3D character viewer in the proposal stage with the supplied proposal MP4.
- The YES action switches to the supplied acceptance/hug MP4.
- The final congratulations screen, confetti/hearts, feedback choices, and restart interaction remain active after the second clip ends.
- Added responsive 9:16 video sizing and a deep-blue stage with feathered edges to visually blend the clip background.
- Note: the source clips contain a baked-in animated blue background, not alpha transparency. The stage color/edges are blended; the original background is not fully removed.


## Current requested update (December 11, 2026)
- Removed the public-facing Admin navigation link. The separate `/admin/` route remains available for authorized administration and its APIs continue to require the admin session.
- Added server-generated UPI payment QR codes using the `UPI_ID` and `UPI_NAME` environment variables and the selected plan amount (₹49 Pro / ₹99 Ultra). The customer still submits the UTR and receipt; payment remains pending until manually approved.
- Added `public/immersive-room.mjs`: a WebGL room with four enclosed walls, floor, ceiling, architectural trim, warm lights, shadows, decorative lights, dynamic photo frames and a 360-degree camera tour. Uploaded images are distributed without repeats when there are at least four photos; one to three photos are repeated to fill the gallery. Frame image fitting preserves aspect ratio.
- Added a wall-mounted portrait screen using `THREE.VideoTexture`. Proposal and YES/hug clips use the same screen mesh; the room and photos are kept alive while switching clips. Celebration begins after the hug clip ends (or a playback error fallback). YES and NO controls remain available, and restart returns to the gate.
- Updated `npm run check` to include the new 3D room module. JavaScript syntax checks pass. `ffprobe` confirmed both supplied MP4s are H.264, portrait 360×640, 8 seconds.
- Verification limitation: `npm install` timed out in this workspace, so dependencies were not installed and no live Express/MongoDB/UPI endpoint, browser/WebGL, desktop/mobile interaction, or Render deployment test could be completed here. Configure production environment values and run the browser checklist before announcing the deployment as live.


## Screenshot-driven repair (December 11, 2026)
- Fixed the 3D room camera placement: the previous camera was outside the front wall, so the near wall occluded the interior and the visitor saw a large blank/dark panel. The camera now starts inside the room facing the back-wall screen.
- Deferred WebGL room creation until after the gate opens and the gallery is visible, then waits for layout frames before sizing the renderer. This avoids initializing a hidden 1×1 canvas. Resize uses the host's measured bounding box.
- Cloudinary is now required by default instead of silently falling back to local disk in development. Local disk storage is available only when explicitly set to `UPLOAD_PROVIDER=local` in development. `/api/upload/config` reports provider readiness without exposing credentials.
- `npm run check` passes after these changes. Live browser/WebGL and live Cloudinary upload tests still require running the app with installed dependencies and the user's private `.env` credentials.


## Non-expiring 3D credit recharge update
- Pro and Ultra are now usage-based recharge packs, not monthly subscriptions. Default Pro grants 3 3D credits per approved payment; default Ultra grants 10. Admin can change both pack sizes and both prices.
- Credits have no date-based expiry. Each successful 3D creation consumes one credit. A failed creation refunds its reserved credit. When a new payment is approved, the account balance is replaced with the newly purchased pack; unused previous credits do not roll into the new pack.
- Free accounts can create 3 Normal Cards total. Accounts with an approved paid recharge can create unlimited Normal Cards. Normal and 3D template modes are validated by the backend.
- Payment receipt screenshot is mandatory at both browser and API level; UTR is optional. Admin approval grants credits exactly once, and the payment record stores the number granted.
- Added PlanBalance persistence, remaining-credit display in My Creations/payment status, Admin user credit visibility, admin-configurable recharge packs/prices, and a safe legacy approved-payment balance bootstrap.
- Verification performed for this update: `npm run check` passes (JavaScript syntax checks). Database migration/runtime behavior, real UPI transfers, Cloudinary uploads and browser/WebGL interactions require the user's configured environment and were not live-tested in this workspace.


## Security audit hardening (December 11, 2026)
- Removed caller-controlled owner-key authorization from private user APIs; signed-in session is now required.
- Stopped returning owner keys from auth responses.
- Added user auth rate limiting and dedicated USER_SESSION_SECRET requirement.
- Tightened cookies to SameSite=Strict and restricted production CORS to configured origins.
- Enabled Helmet CSP and reduced JSON request body limit.
- Automated JavaScript syntax check passed. `npm install` timed out; live integration/security tests remain outstanding.

## Template-specific generation update (2026-12-11)
- Added category-specific Normal Card and 3D template records for all ten categories.
- Replaced the single generic Normal Card renderer with category-specific experiences for Birthday, Anniversary, Friendship, Our Memories, Love Letter, Gift Surprise, Digital Invitation, Ask a Question, and Just Because.
- Added separate perspective-based immersive 3D presentations and category-specific reveal interactions for non-proposal categories. Proposal continues to use its dedicated museum/Three.js room and video sequence.
- Added optional custom question input and persisted it in surprise settings for the Ask a Question experience.
- `npm run check` and ZIP integrity check passed. Browser/WebGL, MongoDB, Cloudinary, UPI and end-to-end deployment tests have not been run in this environment; do not treat this as a production QA certification.
