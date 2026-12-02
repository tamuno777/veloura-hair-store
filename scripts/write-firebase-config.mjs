import fs from "node:fs";
import path from "node:path";

const env = process.env;

const config = {
  projectId: env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || "",
  appId: env.FIREBASE_APP_ID || env.VITE_FIREBASE_APP_ID || "",
  apiKey: env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || "",
  authDomain: env.FIREBASE_AUTH_DOMAIN || env.VITE_FIREBASE_AUTH_DOMAIN || "",
  storageBucket: env.FIREBASE_STORAGE_BUCKET || env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  measurementId: env.FIREBASE_MEASUREMENT_ID || env.VITE_FIREBASE_MEASUREMENT_ID || "",
  oAuthClientId: env.GOOGLE_OAUTH_CLIENT_ID || env.VITE_GOOGLE_OAUTH_CLIENT_ID || "",
  recaptchaSiteKey: env.RECAPTCHA_SITE_KEY || env.VITE_RECAPTCHA_SITE_KEY || "",
};

const outputPath = path.resolve(process.cwd(), "firebase-applet-config.json");
fs.writeFileSync(outputPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");