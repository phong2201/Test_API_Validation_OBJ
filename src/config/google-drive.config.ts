/**
 * Google Drive API authentication via environment variables.
 *
 * Required env vars:
 * - `GOOGLE_CLIENT_EMAIL` — email service account
 * - `GOOGLE_PRIVATE_KEY` — PEM private key (supports literal `\n`)
 * - `DRIVE_FOLDER_ID` — Drive folder ID containing `*_config` files
 */

import { google, drive_v3 } from 'googleapis';

/** JWT readonly scope for Drive API. */
const DRIVE_READONLY_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

/**
 * Normalizes a private key from env (unescapes `\n`, trims quotes).
 *
 * Supports: quoted `.env` values and single-line `\n`-escaped keys in Docker/K8s/CI.
 *
 * @param raw - Raw env value from `GOOGLE_PRIVATE_KEY`
 * @returns PEM key or undefined
 */
function normalizePrivateKey(raw: string | undefined): string | undefined {
  if (!raw) {
    return undefined;
  }

  return raw
    .replace(/\\n/g, '\n')
    .replace(/^["']+|["',]+$/g, '')
    .trim();
}

/**
 * Creates an authenticated Google Drive v3 client via Service Account.
 *
 * @returns Authenticated Drive v3 client
 * @throws {Error} When env vars are missing
 *
 * @example
 * // .env
 * // GOOGLE_CLIENT_EMAIL=your-sa@project.iam.gserviceaccount.com
 * // GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
 * // DRIVE_FOLDER_ID=1F09GHls2y9m44YAGuq_vek9KoOJpXtv0
 * const drive = getGoogleDriveClient();
 */
export function getGoogleDriveClient(): drive_v3.Drive {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);

  if (!clientEmail || !privateKey) {
    throw new Error(
      'Missing GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY. Check your .env file.',
    );
  }

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: [DRIVE_READONLY_SCOPE],
  });

  return google.drive({ version: 'v3', auth });
}

/**
 * Returns the Drive folder ID that holds client config files.
 *
 * @returns Folder ID from env
 * @throws {Error} When env var is missing
 */
export function getDriveFolderId(): string {
  const folderId = process.env.DRIVE_FOLDER_ID;
  if (!folderId) {
    throw new Error('Missing DRIVE_FOLDER_ID. Check your .env file.');
  }
  return folderId;
}
