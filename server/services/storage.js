import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { Storage } from "@google-cloud/storage";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

// Driver detection: if GCS env vars are set, use GCS; otherwise fall back to local FS (dev only).
const gcsProject = process.env.GCP_PROJECT_ID;
const gcsBucket = process.env.GCS_BUCKET_NAME;
const useGCS = Boolean(gcsProject && gcsBucket);

export const storageDriver = useGCS ? "gcs" : "local";
export const isStorageConfigured = true; // local is always available as fallback

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

let gcsBucketHandle = null;
if (useGCS) {
  const keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const keyJsonInline = process.env.GCP_SERVICE_ACCOUNT_JSON;
  const opts = { projectId: gcsProject };
  if (keyJsonInline) {
    try {
      opts.credentials = JSON.parse(keyJsonInline);
    } catch (e) {
      console.error("[storage] GCP_SERVICE_ACCOUNT_JSON is not valid JSON:", e.message);
    }
  } else if (keyFilename) {
    opts.keyFilename = keyFilename;
  }
  // else: ADC — Cloud Run runtime SA, or `gcloud auth application-default login` locally
  gcsBucketHandle = new Storage(opts).bucket(gcsBucket);
  const credSource = keyJsonInline
    ? "inline JSON"
    : keyFilename
    ? `keyfile (${keyFilename})`
    : "ADC (runtime/default)";
  console.log(`[storage] driver: GCS · bucket: gs://${gcsBucket} · credentials: ${credSource}`);
} else {
  fs.mkdir(UPLOADS_DIR, { recursive: true }).catch((e) =>
    console.error("[storage] failed to create uploads dir:", e.message)
  );
  console.log(
    `[storage] driver: local filesystem (dev) · dir: ${UPLOADS_DIR}\n` +
      "          set GCP_PROJECT_ID and GCS_BUCKET_NAME in .env to switch to GCS."
  );
}

export async function uploadBuffer(storageKey, buffer, mimeType) {
  if (useGCS) {
    await gcsBucketHandle.file(storageKey).save(buffer, {
      metadata: { contentType: mimeType, cacheControl: "private, max-age=300" },
      resumable: false,
      validation: false,
    });
    return;
  }
  const filePath = path.join(UPLOADS_DIR, storageKey);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer);
}

export async function deleteObject(storageKey) {
  if (useGCS) {
    try {
      await gcsBucketHandle.file(storageKey).delete();
    } catch (e) {
      if (e.code !== 404) console.error("[storage] gcs delete failed:", e.message);
    }
    return;
  }
  try {
    await fs.unlink(path.join(UPLOADS_DIR, storageKey));
  } catch (e) {
    if (e.code !== "ENOENT") console.error("[storage] local delete failed:", e.message);
  }
}

export async function getReadSignedUrl(storageKey, originalName, expiresInMs = 60 * 60 * 1000) {
  if (useGCS) {
    const [url] = await gcsBucketHandle.file(storageKey).getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + expiresInMs,
      responseDisposition: `inline; filename="${encodeURIComponent(originalName)}"`,
    });
    return url;
  }
  // Local: short-lived JWT bound to the storage key
  const token = jwt.sign(
    { key: storageKey },
    process.env.JWT_SECRET,
    { expiresIn: Math.floor(expiresInMs / 1000) }
  );
  const base =
    process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 8080}`;
  const qs = new URLSearchParams({ k: storageKey, t: token, n: originalName });
  return `${base}/api/local-files?${qs.toString()}`;
}

export async function readLocalFile(storageKey) {
  if (useGCS) throw new Error("readLocalFile called in GCS mode");
  return fs.readFile(path.join(UPLOADS_DIR, storageKey));
}
