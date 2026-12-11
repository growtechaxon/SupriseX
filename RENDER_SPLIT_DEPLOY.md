# SurpriseX — Separate Render deployment

This project is split into two independently deployed Render services:

- **surprisex-api**: Node/Express + MongoDB API.
- **surprisex-frontend**: Render Static Site hosting the public website, admin panel, viewer pages, videos, and local Three.js assets.

## Deploy from GitHub with Render Blueprint

1. Upload the contents of this project folder to the root of a GitHub repository (do not upload the ZIP as a single file). Ensure `.env` and `node_modules` are not committed.
2. In Render choose **New → Blueprint**, connect the repository, and let Render read `render.yaml`. It creates the API Web Service and the frontend Static Site.
3. During setup, supply the backend secrets: `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `USER_SESSION_SECRET`, `UPI_ID`, `UPI_NAME`, and Cloudinary credentials. Use long random session secrets (32+ characters).
4. After both services have been created, copy their assigned HTTPS URLs. Set these backend environment variables:
   - `FRONTEND_URL` = exact frontend URL, e.g. `https://surprisex-frontend.onrender.com`
   - `ALLOWED_ORIGINS` = same exact frontend origin (no trailing slash)
   - `API_PUBLIC_URL` = exact backend URL, e.g. `https://surprisex-api.onrender.com`
5. Set the frontend Static Site environment variable `SURPRISEX_API_URL` to the exact backend URL (no `/api` suffix). Trigger deploy for both services. The static build creates `config.js` and copies Three.js into `public/vendor/three`.
6. Open `https://YOUR-FRONTEND.onrender.com` and test registration/login, template list, create card, `/s/<slug>`, image upload, admin login, payment submission and QR. API health: `https://YOUR-BACKEND.onrender.com/health`.

## Important settings

- MongoDB Atlas Network Access must allow connections from Render. For production, prefer the provider's current outbound IP guidance or a carefully restricted network policy; do not leave `0.0.0.0/0` enabled unless you understand the exposure.
- Configure Cloudinary for persistent uploads. Render local filesystem is ephemeral; do not rely on local upload storage in production.
- Frontend and backend requests use credentialed CORS. Backend `ALLOWED_ORIGINS` must exactly match the frontend origin. Session cookies are `HttpOnly`, `Secure` in production, and `SameSite=None` to support separate frontend/backend hosts. Browser privacy settings can still restrict third-party cookies; using custom domains under the same site (for example `www.example.com` and `api.example.com`) is preferable.
- The backend `FRONTEND_URL` is used to generate share links and QR codes, so it must be the frontend URL, not the API URL.
- Never commit `.env`, credentials, API keys, or payment secrets. If a secret was ever committed, rotate it.

## Local development

1. `npm install`
2. Copy `.env.example` to `.env` and configure MongoDB, admin and upload credentials.
3. Run `npm start`; this local server is API-only on port 5000. For local frontend development, serve `public/` with a static server and set `window.SURPRISEX_API_BASE` in `public/config.js` to `http://localhost:5000`.

The Render static-site rewrite routes `/s/<slug>` to `view.html`; the browser-side viewer then loads surprise data from the API.
