# Notes App

Personal notes app with user registration, login, **forgot-password email reset**, **image / PDF attachments**, and full CRUD on notes. Production-grade dark UI with marketing landing page.

**Stack:** Node.js + Express · React + Vite + Material UI · Turso libSQL · JWT auth · bcrypt · Resend (email) · **Google Cloud Storage (attachments)**.

## Tables

- `users(id, email UNIQUE, password_hash, created_at)`
- `notes(id, user_id FK→users, title, body, created_at, updated_at)`
- `password_reset_tokens(id, user_id FK→users, token_hash UNIQUE, expires_at, used_at, created_at)`
- `attachments(id, note_id FK→notes, user_id FK→users, storage_key UNIQUE, original_name, mime_type, size_bytes, created_at)`

Notes are scoped per `user_id`. Reset tokens are SHA-256 hashed, expire in 1 hour, single-use. Attachments live in GCS; the DB only stores metadata + a storage key. Signed URLs (1-hour validity) are generated on every notes fetch — keeps the bucket fully private.

## Run locally

```bash
# Terminal 1 — backend
cd server && npm run dev          # http://localhost:8080

# Terminal 2 — frontend
cd client && npm run dev          # http://localhost:5173
```

The app boots fine without email or GCS configured — emails get logged to the console, and attachment endpoints return a 503 with a clear hint until you set them up.

---

## GCS setup (one-time, for attachments)

The attachment feature requires a Google Cloud Storage bucket + service account. ~10 minutes total.

### 1. Create a GCP project (or pick an existing one)

If you don't have a project yet:

```bash
gcloud auth login
gcloud projects create notes-app-$(date +%s) --name="Notes App"
```

Or via console: https://console.cloud.google.com/projectcreate

Set as active:

```bash
gcloud config set project YOUR_PROJECT_ID
```

### 2. Enable the Cloud Storage API + create the bucket

```bash
gcloud services enable storage.googleapis.com

# Pick a globally unique bucket name; ap-south1 is Mumbai (closest to your Turso region).
gcloud storage buckets create gs://YOUR_PROJECT_ID-notes-attachments \
  --location=asia-south1 \
  --uniform-bucket-level-access \
  --public-access-prevention
```

Keep the bucket private (default). Files are served via signed URLs from the backend.

### 3. Create a service account with bucket access

```bash
PROJECT_ID=$(gcloud config get-value project)

gcloud iam service-accounts create notes-app-storage \
  --display-name="Notes App Storage"

# Grant write access only to the attachments bucket.
gcloud storage buckets add-iam-policy-binding gs://$PROJECT_ID-notes-attachments \
  --member="serviceAccount:notes-app-storage@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"

# Also grant the bucket-level role needed for V4 signed URLs.
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:notes-app-storage@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountTokenCreator"
```

### 4. Download the service-account key

```bash
gcloud iam service-accounts keys create server/gcp-key.json \
  --iam-account="notes-app-storage@$PROJECT_ID.iam.gserviceaccount.com"
```

This writes `server/gcp-key.json` (already gitignored — **never commit it**).

### 5. Fill in `server/.env`

```env
GCP_PROJECT_ID=your-project-id
GCS_BUCKET_NAME=your-project-id-notes-attachments
GOOGLE_APPLICATION_CREDENTIALS=./gcp-key.json
```

Restart the server. You should see `[storage] GCS bucket: gs://...` in the logs.

### 6. Try it

In the app: open any note → **Edit** → drag a screenshot or PDF onto the drop zone → **Save**. The file lands in your GCS bucket; the note now renders an image thumbnail (click for lightbox) or a PDF card (click to open in a new tab).

---

## Email setup (Resend)

Until `RESEND_API_KEY` is set, password-reset links are printed to the **server console**. To send real emails: sign up at https://resend.com (free tier 3k/month), paste the API key into `server/.env`, restart. See main README section above for production domain verification.

## API

| Method | Path                                  | Auth | Body                       |
|--------|---------------------------------------|------|----------------------------|
| POST   | /api/auth/register                    | -    | `{email, password}`        |
| POST   | /api/auth/login                       | -    | `{email, password}`        |
| POST   | /api/auth/forgot-password             | -    | `{email}`                  |
| POST   | /api/auth/reset-password              | -    | `{token, password}`        |
| GET    | /api/notes                            | yes  | -                          |
| POST   | /api/notes                            | yes  | `{title, body}`            |
| GET    | /api/notes/:id                        | yes  | -                          |
| PUT    | /api/notes/:id                        | yes  | `{title, body}`            |
| DELETE | /api/notes/:id                        | yes  | -                          |
| POST   | /api/notes/:id/attachments            | yes  | multipart `files[]`        |
| DELETE | /api/attachments/:id                  | yes  | -                          |

Auth header: `Authorization: Bearer <token>`.
Attachments: `multipart/form-data`, field name `files`, max 10 files per request, 10 MB each, types: PNG / JPG / GIF / WebP / PDF.

## Security notes

- `server/.env`, `server/gcp-key.json` — never commit.
- GCS bucket is private; signed URLs (1 h) gate every read.
- Attachments are partitioned by user id in the bucket: `u<userId>/<uuid>.<ext>`.
- `/api/auth/forgot-password` is enumeration-safe (always 200).
- Reset tokens: SHA-256 hashed at rest, 1-hour expiry, single-use.
- Rotate Turso token: `turso db tokens invalidate notes-app && turso db tokens create notes-app`.
