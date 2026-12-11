# SurpriseX — Full-stack surprise website

## Included
- Responsive SurpriseX public website, category/template selection and creation flow.
- Express API with MongoDB persistence, random public share slugs, owner-key protected edit/delete/dashboard API primitives and QR endpoint.
- Public share pages at `/s/:slug` with an animated gate, a real Three.js four-wall romantic room (floor, ceiling, trim, warm lighting, shadows and floating details), dynamic uploaded photo frames, a 360-degree camera tour, wall-mounted proposal video screen using `THREE.VideoTexture`, YES/NO interaction, hug video and post-video celebration/restart.
- Photo uploads (up to 12 files per request, 5 MB each). Cloudinary is required by default: configure `CLOUDINARY_URL` or all three Cloudinary credentials in `.env`. The app does not silently claim a local-disk upload is a Cloudinary upload. For intentionally local-only development, set `UPLOAD_PROVIDER=local` (development only). Check `/api/upload/config` for readiness; it never exposes credentials.
- Bundled male/female clothed 3D GLB character assets in `public/models/`, Three.js rendering, lighting, shadows, responsive resizing, AnimationMixer and authored Idle/Walk/Kneel/Stand/Lift/Embrace/Kiss animation sequences.
- Graceful fallback to Three.js-created clothed rigged characters if a bundled GLB cannot load.
- Helmet, API rate limiting, image type/size limits and safe API error responses.

## Important character-quality note
The bundled characters are stylized, clothed 3D characters, not photorealistic scanned humans. Their joint-based animation clips are authored for this experience; the lift is a staged visual approximation, not a physically constrained two-person carry or motion-capture animation. The GLB characters are included locally, so the scene does not depend on a third-party model host. Three.js and GLTFLoader are served locally from the installed `three` npm dependency through the Express `/vendor/three` route; the visitor's browser does not need a third-party CDN.

## Requirements
- Node.js 18 or newer
- MongoDB database (MongoDB Atlas is suitable)
- Cloudinary account for durable photo uploads in production (recommended)

## Run locally
1. Extract the project ZIP.
2. Open a terminal in the project folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Set `MONGODB_URI` to your MongoDB connection string.
6. Set `CLOUDINARY_URL` or all three Cloudinary credentials in `.env` for image uploads; restart the backend and confirm `/api/upload/config` returns `cloudinaryConfigured: true`.
6. Keep `BASE_URL=http://localhost:5000` for local development.
7. Configure `ADMIN_EMAIL`, a strong `ADMIN_PASSWORD`, and a random `ADMIN_SESSION_SECRET` of at least 32 characters.
8. Configure `UPI_ID` and `UPI_NAME` for manual UPI instructions and QR generation.
9. (Optional) For Google sign-in, create a Google OAuth Web application client; add `http://localhost:5000/api/auth/google/callback` as an Authorized redirect URI and fill `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` and `USER_SESSION_SECRET` in `.env`.
10. Run `npm start` and open `http://localhost:5000`.
11. Run `npm run check` to check JavaScript syntax.


## Deploy to Render
A `render.yaml` Blueprint is included.
1. Push this project to a GitHub repository.
2. In Render, create a new Blueprint from that repository.
3. Set the prompted `MONGODB_URI` to your production MongoDB connection string.
4. After Render assigns a public domain, set `BASE_URL` to that exact HTTPS URL (for example `https://your-service.onrender.com`).
5. In your Cloudinary dashboard, copy `CLOUDINARY_URL` (format `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`) or set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in the hosting environment. Keep credentials private and redeploy after setting them.
6. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a random `ADMIN_SESSION_SECRET` (minimum 32 characters). Keep all three private.
7. For Google sign-in, create a Web application OAuth client in Google Cloud Console. Add `https://YOUR-RENDER-DOMAIN/api/auth/google/callback` as an Authorized redirect URI. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` (the exact same URL) and a random `USER_SESSION_SECRET` (32+ characters) in Render.
8. Set `UPI_ID` and `UPI_NAME` for manual UPI payments. Do not put secrets in frontend files.

The app exposes `/api/health` for deployment health checks. Do not commit `.env` or production secrets to GitHub.

## Admin panel and manual payments
- Open `/admin/` and sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables. Admin sessions are signed, HTTP-only cookies with an 8-hour expiry; login attempts are rate limited.
- The admin dashboard shows user, surprise, template and payment counts plus verified revenue. It lists existing users and generated surprise cards, and supports deleting a card record or deleting a user together with that user’s surprise and payment records. It polls pending payment requests every 20 seconds and supports approve/reject decisions after checking the actual UPI transaction.
- Templates are stored in MongoDB and can be added, activated/deactivated, or deleted. Deleting a template does not delete existing surprise records or public links.
- Customers submit their name, email and a mandatory payment screenshot; UTR/transaction ID is optional. The admin verifies the actual UPI transaction manually. Approval grants a fresh non-expiring credit pack: Pro defaults to 3 3D credits and Ultra to 10. Every successful 3D creation consumes one credit. When credits reach zero, the customer must submit another payment and wait for approval. Recharging replaces any remaining credits with the newly purchased pack. Paid owners can create unlimited Normal Cards; Free owners can create 3 Normal Cards total. Failed 3D creation restores its reserved credit.
- Configure `UPI_ID` and `UPI_NAME`; default prices are ₹49 for Pro and ₹99 for Ultra and can be changed in Admin → Recharge credits & pricing. Pro/Ultra credit pack sizes and the Free Normal Card limit are also admin-configurable.
- Customers can register with name, Gmail address and password, then sign in with the same email/password. Passwords are stored as salted scrypt hashes; sessions use the `USER_SESSION_SECRET` HTTP-only cookie. Existing Google-created user records remain visible in Admin, but those legacy accounts need a password-based account setup before they can use email/password sign-in.
- Admin credentials and session secret must be configured before deployment. Rotate any credentials that may have been shared.


## Production checklist
- Configure MongoDB Atlas network access and a least-privilege database user.
- Configure Cloudinary for durable uploaded photos.
- Set the production `BASE_URL` to the deployed HTTPS domain.
- Test creating a surprise, uploading multiple photos, opening `/s/:slug`, the museum tour, 3D proposal, YES sequence, feedback and restart on desktop and mobile.
- Confirm that the deployment installs the `three` npm dependency; Three.js modules are served locally by Express.
- Configure backups, monitoring, privacy/retention controls and moderation before public launch.


## Proposal story videos
The Museum proposal stage uses the two supplied vertical MP4 clips:
- `public/videos/proposal.mp4` plays when the visitor enters the proposal stage.
- `public/videos/yes-hug.mp4` plays after the visitor selects **YES**.
- When the second clip ends, the existing congratulations, hearts/confetti, feedback buttons, and restart flow appear.

The clips are 360×640 H.264 MP4 files. The proposal and acceptance clips are mapped to the same portrait screen mesh in the 3D room using `THREE.VideoTexture`; the videos are switched without recreating the room or photo frames. The source clips have an animated blue background baked into the video; they are not true transparent/alpha-channel videos.


## Plan, template and card modes
- Admin → Recharge credits & pricing controls the Free Normal Card lifetime limit, Pro 3D credits per recharge, Ultra 3D credits per recharge and Pro/Ultra UPI prices.
- Admin → Templates lets the administrator choose each template's Free/Pro/Ultra tier and Normal/3D mode.
- Every surprise category is seeded with a Normal card and a matching 3D experience template. Normal cards do not initialize Three.js; 3D templates use the shared immersive room experience.
- Payment screenshot is mandatory; UTR is optional. Name and valid email are required; payments remain pending until manual admin verification. If a UTR is supplied, it must be unique.
- Pro and Ultra credits do not expire by date. A new approved recharge replaces the current remaining balance with the new pack. A successful 3D creation consumes one credit; failed creation restores it.
- On MongoDB startup, the payment UTR index is migrated to a partial unique index so multiple submissions without a UTR are allowed.


## Security hardening notes (this update)
- Private user operations (creation, upload, dashboard, edit/delete, usage and payment status/submission) now require a signed-in HTTP-only user session; caller-supplied `ownerKey` and `x-owner-key` are no longer accepted as authorization.
- User owner keys are no longer returned by registration, login or `/api/auth/me` responses. Keep old browser owner-key values only as obsolete local data; they are not authorization.
- User registration/login now have an additional rate limiter. User sessions require a dedicated `USER_SESSION_SECRET`; it no longer falls back to the admin signing secret.
- Session cookies use `SameSite=Strict`; production cookies also use `Secure`.
- CORS is restricted to `ALLOWED_ORIGINS` (or `BASE_URL`) in production. Set the exact frontend origin(s), comma-separated, in the hosting environment.
- Helmet security headers and a restrictive Content Security Policy are enabled. If your deployment needs additional external image/script domains, explicitly review and add only the required origins.
- `npm install` and live dependency/database/payment/browser testing were not completed in this environment; run the deployment checklist before production use.

## Template-specific experiences

The template catalog seeds a Normal Card and a separate 3D Experience for each of the ten supported categories: Love Proposal, Birthday, Anniversary, Friendship, Our Memories, Love Letter, Gift Surprise, Digital Invitation, Ask a Question, and Just Because. Each template ID resolves to its own category experience rather than rendering every Normal Card as the same generic card or routing every 3D template into the proposal room. Birthday includes a wish/celebration reveal; Anniversary a relationship timeline; Friendship friendship badges; Memories a time-capsule reveal; Love Letter a letter reveal; Gift Surprise an unwrapping reveal; Digital Invitation an RSVP interaction; Ask a Question answer choices; Just Because a personal note; Love Proposal retains its dedicated museum/romantic-room flow. The non-proposal 3D templates use a perspective-based immersive presentation with category-specific styling and interactions; the proposal template retains the Three.js room/video experience.

## UI/template interaction update
See `UI_TEMPLATE_POPUP_FIX.md` for the category-click fix, per-template actions, sign-in gating, custom message popups, My Creations dialog, and admin confirmation dialogs. If the template gallery cannot load, first ensure the MongoDB Atlas cluster is running and the current server IP is allowed in Atlas Network Access; templates are loaded from MongoDB.
