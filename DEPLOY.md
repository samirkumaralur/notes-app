# Deploy to GCP — Cloud Run

Step-by-step deployment of the Notes app to Google Cloud Run. **API + frontend run as two Cloud Run services**, attachments live in **GCS**, secrets in **Secret Manager**.

**Time:** ~30–45 minutes first time. Re-deploys are ~3 minutes.

**Cost (light personal usage):** ~$0–2/month. Cloud Run scales to zero. You only pay for: GCS storage (~$0.02/GB/mo), the occasional build minutes (120 free/day), and a few cents of egress.

---

## 0. Prerequisites

Install the Google Cloud SDK (gcloud) if you don't have it:

```bash
brew install --cask google-cloud-sdk
```

Then:

```bash
gcloud --version
gcloud auth login
gcloud auth application-default login    # used by local SDKs
```

You will also need to **link a billing account** to your project — Cloud Run won't work without one. Free tier covers light usage; you won't be charged unexpectedly for personal use.

---

## 1. Create the GCP project

Pick a unique project ID (only lowercase, digits, dashes). Replace `<YOUR>` below.

```bash
export PROJECT_ID="notes-app-<YOUR>"
export REGION="asia-south1"          # Mumbai — closest to your Turso region

gcloud projects create $PROJECT_ID --name="Notes App"
gcloud config set project $PROJECT_ID
gcloud config set run/region $REGION
```

Link billing in the console:
**https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT_ID**

Or via CLI if you know your billing account ID:
```bash
gcloud beta billing accounts list
gcloud beta billing projects link $PROJECT_ID --billing-account=<BILLING_ACCOUNT_ID>
```

---

## 2. Enable required APIs

```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  storage.googleapis.com \
  secretmanager.googleapis.com \
  iamcredentials.googleapis.com
```

This takes ~1 minute.

---

## 3. Create the GCS attachments bucket

```bash
export BUCKET="$PROJECT_ID-attachments"

gcloud storage buckets create gs://$BUCKET \
  --location=$REGION \
  --uniform-bucket-level-access \
  --public-access-prevention
```

Private bucket — the API serves signed URLs.

---

## 4. Create an Artifact Registry repo (for container images)

```bash
gcloud artifacts repositories create notes-app \
  --repository-format=docker \
  --location=$REGION \
  --description="Notes app container images"

# Configure Docker to push to this registry (only needed if you docker push locally;
# gcloud builds submit does this automatically).
gcloud auth configure-docker $REGION-docker.pkg.dev
```

---

## 5. Store secrets in Secret Manager

Use the values from your local `server/.env`.

```bash
# Turso DB token
echo -n "<paste TURSO_AUTH_TOKEN here>" | gcloud secrets create turso-auth-token --data-file=-

# JWT signing secret (rotate from local — generate fresh for prod)
openssl rand -hex 32 | gcloud secrets create jwt-secret --data-file=-

# Resend API key (optional — leave empty for console-log fallback)
echo -n "<paste RESEND_API_KEY here or skip this command>" | gcloud secrets create resend-api-key --data-file=-
```

If you skip Resend, comment out the `RESEND_API_KEY` line in the deploy command in step 8.

---

## 6. Create the runtime service account

This is the identity the API runs as. It gets read/write on the bucket and read on secrets — no JSON key file needed.

```bash
export SA_EMAIL="notes-api-sa@$PROJECT_ID.iam.gserviceaccount.com"

gcloud iam service-accounts create notes-api-sa \
  --display-name="Notes API runtime SA"

# Read/write to attachments bucket
gcloud storage buckets add-iam-policy-binding gs://$BUCKET \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/storage.objectAdmin"

# Required for V4 signed URLs (the SA signs URLs for itself)
gcloud iam service-accounts add-iam-policy-binding $SA_EMAIL \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/iam.serviceAccountTokenCreator"

# Read access to each secret
for SECRET in turso-auth-token jwt-secret resend-api-key; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:$SA_EMAIL" \
    --role="roles/secretmanager.secretAccessor" 2>/dev/null || true
done
```

---

## 7. Build & push the API container

From the repo root:

```bash
export API_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/notes-app/notes-api:v1"

gcloud builds submit ./server --tag $API_IMAGE
```

Takes 2–4 minutes the first time.

---

## 8. Deploy the API

```bash
gcloud run deploy notes-api \
  --image=$API_IMAGE \
  --region=$REGION \
  --platform=managed \
  --allow-unauthenticated \
  --service-account=$SA_EMAIL \
  --memory=512Mi \
  --cpu=1 \
  --concurrency=80 \
  --min-instances=0 \
  --max-instances=2 \
  --timeout=60 \
  --port=8080 \
  --set-env-vars="NODE_ENV=production,APP_NAME=My Notes,TURSO_DATABASE_URL=libsql://notes-app-samiralur.aws-ap-south-1.turso.io,EMAIL_FROM=onboarding@resend.dev,GCP_PROJECT_ID=$PROJECT_ID,GCS_BUCKET_NAME=$BUCKET,FRONTEND_URL=https://placeholder.invalid" \
  --set-secrets="TURSO_AUTH_TOKEN=turso-auth-token:latest,JWT_SECRET=jwt-secret:latest,RESEND_API_KEY=resend-api-key:latest"
```

When it finishes, **copy the API URL** from the output. Looks like `https://notes-api-xxxxx.a.run.app`.

```bash
export API_URL=$(gcloud run services describe notes-api --region=$REGION --format='value(status.url)')
echo "API: $API_URL"

# Quick check
curl -s "$API_URL/api/health"     # → {"ok":true}
```

---

## 9. Build & push the web container with the API URL baked in

```bash
export WEB_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/notes-app/notes-web:v1"

gcloud builds submit ./client \
  --config ./client/cloudbuild.yaml \
  --substitutions=_API_URL=$API_URL,_IMAGE=$WEB_IMAGE
```

---

## 10. Deploy the web service

```bash
gcloud run deploy notes-web \
  --image=$WEB_IMAGE \
  --region=$REGION \
  --platform=managed \
  --allow-unauthenticated \
  --memory=128Mi \
  --cpu=1 \
  --concurrency=200 \
  --min-instances=0 \
  --max-instances=2 \
  --timeout=30 \
  --port=8080

export WEB_URL=$(gcloud run services describe notes-web --region=$REGION --format='value(status.url)')
echo "Web: $WEB_URL"
```

---

## 11. Patch the API's `FRONTEND_URL` so password-reset emails link correctly

```bash
gcloud run services update notes-api \
  --region=$REGION \
  --update-env-vars="FRONTEND_URL=$WEB_URL"
```

---

## 12. Try it

Open `$WEB_URL` in a browser. Register, create notes, paste a screenshot, attach a PDF. Everything should work end-to-end.

```bash
echo "Open: $WEB_URL"
```

---

## Common follow-ups

### Re-deploy after changes

API only:
```bash
gcloud builds submit ./server --tag $API_IMAGE && \
gcloud run deploy notes-api --image=$API_IMAGE --region=$REGION
```

Web only (after frontend changes):
```bash
gcloud builds submit ./client \
  --config ./client/cloudbuild.yaml \
  --substitutions=_API_URL=$API_URL,_IMAGE=$WEB_IMAGE && \
gcloud run deploy notes-web --image=$WEB_IMAGE --region=$REGION
```

### Tail logs

```bash
gcloud run services logs tail notes-api --region=$REGION
gcloud run services logs tail notes-web --region=$REGION
```

### Custom domain

Map a domain you own (e.g., notes.example.com → web service):

```bash
gcloud beta run domain-mappings create \
  --service=notes-web \
  --domain=notes.yourdomain.com \
  --region=$REGION
```

Then add the DNS records it prints. (Custom domains require domain verification in the GCP console first.)

### Restrict CORS

Currently the API accepts requests from any origin. Once you have a domain, tighten this in `server/index.js`:

```js
app.use(cors({ origin: process.env.FRONTEND_URL }));
```

Then re-deploy the API.

### Rotate secrets

```bash
echo -n "<new value>" | gcloud secrets versions add jwt-secret --data-file=-
# Cloud Run picks up `:latest` on next request; force redeploy if you want it now:
gcloud run services update notes-api --region=$REGION --update-env-vars="DUMMY=$(date +%s)"
```

### Tear down (delete everything to stop billing)

```bash
gcloud run services delete notes-api --region=$REGION --quiet
gcloud run services delete notes-web --region=$REGION --quiet
gcloud artifacts repositories delete notes-app --location=$REGION --quiet
gcloud storage rm --recursive gs://$BUCKET
# Or nuke the whole project:
gcloud projects delete $PROJECT_ID
```

---

## Troubleshooting

**"403 Forbidden" on a request to the API:** the runtime SA likely doesn't have the right secret/bucket bindings. Re-run the bindings in step 6.

**Signed URLs return "SignBlob requires…":** the SA is missing `roles/iam.serviceAccountTokenCreator` on itself (step 6, last block).

**Frontend loads but API calls 404 / CORS errors:** `VITE_API_URL` wasn't baked into the build. Re-run step 9 — make sure `_API_URL=$API_URL` is set.

**Image upload returns 503:** `GCP_PROJECT_ID` / `GCS_BUCKET_NAME` aren't set on the API service. Check `gcloud run services describe notes-api --region=$REGION`.

**Password reset email link points to wrong host:** `FRONTEND_URL` wasn't updated after web deploy. Re-run step 11.
