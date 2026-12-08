// Uploads the local brand-kit/ folder to the private Supabase "brand-kit" bucket.
//
//   node --env-file=.env.local scripts/upload-brand-kit.mjs
//
// The bucket is private and has no storage policies, so only the server (with
// SUPABASE_SECRET_KEY) can read it. The admin Brand kit page checks the user is
// staff before handing out a short-lived link. brand-kit/ holds client quotes
// and invoices, so it is gitignored: keep it out of the repository.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "brand-kit";
const ROOT = path.resolve("brand-kit");
const TYPES = {
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon",
  ".pdf": "application/pdf", ".html": "text/html; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".json": "application/json",
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (run with --env-file=.env.local).");
  process.exit(1);
}
if (!fs.existsSync(path.join(ROOT, "manifest.json"))) {
  console.error("brand-kit/manifest.json not found. Run this from the project folder.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: bucket } = await supabase.storage.getBucket(BUCKET);
if (!bucket) {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: false, fileSizeLimit: "20MB" });
  if (error) throw error;
  console.log(`Created private bucket "${BUCKET}".`);
} else if (bucket.public) {
  console.error(`Bucket "${BUCKET}" is public. Make it private in Supabase before uploading.`);
  process.exit(1);
}

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
})(ROOT);

let failed = 0;
for (const full of files) {
  const key = path.relative(ROOT, full).split(path.sep).join("/");
  const { error } = await supabase.storage.from(BUCKET).upload(key, fs.readFileSync(full), {
    upsert: true,
    contentType: TYPES[path.extname(full).toLowerCase()] ?? "application/octet-stream",
  });
  if (error) {
    failed++;
    console.error(`  failed ${key}: ${error.message}`);
  }
}
console.log(`Uploaded ${files.length - failed} of ${files.length} files to "${BUCKET}".`);
process.exit(failed ? 1 : 0);
