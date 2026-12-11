# Cloudinary image upload setup

Production image uploads are stored on Cloudinary. Do not put credentials in frontend JavaScript.

1. Create/sign in to a Cloudinary account at https://cloudinary.com/.
2. Open the Cloudinary Console / Dashboard.
3. Copy the **Cloud name**, **API Key**, and **API Secret**.
4. In Render, open the `surprisex` web service → Environment. Add either the single `CLOUDINARY_URL` value (format `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`) or these three exact variables:
   - `CLOUDINARY_CLOUD_NAME` = your Cloud name
   - `CLOUDINARY_API_KEY` = your API Key
   - `CLOUDINARY_API_SECRET` = your API Secret
5. Save changes and redeploy the service.
6. Test by creating a surprise with one JPG/PNG photo. The upload endpoint should return `storage: "cloudinary"`.

Limits: 5 MB per image, maximum 12 images per request; JPG, PNG, WEBP and GIF are accepted. The API Secret must remain server-side and must never be committed to GitHub. If you use `CLOUDINARY_URL`, leave the three individual fields empty.

If uploads fail, verify all three values are copied exactly and that the Cloudinary account is active and within its usage limits. The application intentionally returns a safe, actionable error without exposing credentials or provider internals.


## Local development upload check

The app no longer silently saves photos to local disk when Cloudinary is missing. Configure `CLOUDINARY_URL` or all three `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` values in `.env`, then fully restart `npm run dev`. Open `/api/upload/config`; it must return `cloudinaryConfigured: true` and `provider: "cloudinary"`. Never paste the API secret into frontend code or commit `.env`. If you intentionally want local-only development storage, set `UPLOAD_PROVIDER=local` (development only).
