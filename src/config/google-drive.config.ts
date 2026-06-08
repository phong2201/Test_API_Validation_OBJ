/**
 * Cấu hình xác thực Google Drive API qua biến môi trường.
 * Google Drive API authentication via environment variables.
 *
 * Biến bắt buộc / Required env vars:
 * - `GOOGLE_CLIENT_EMAIL` — email service account
 * - `GOOGLE_PRIVATE_KEY` — PEM private key (hỗ trợ `\n` literal / supports literal `\n`)
 * - `DRIVE_FOLDER_ID` — ID folder Drive chứa file `*_config`
 */

import { google, drive_v3 } from 'googleapis';

/** Scope JWT readonly cho Drive API. / JWT readonly scope for Drive API. */
const DRIVE_READONLY_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

/**
 * Chuẩn hóa private key từ env (escape `\n`, trim quotes).
 * Normalizes a private key from env (unescapes `\n`, trims quotes).
 *
 * Hỗ trợ format: local `.env` với `"..."`, Docker/K8s/CI một dòng với `\n`.
 * Supports: quoted `.env` values and single-line `\n`-escaped keys in Docker/K8s/CI.
 *
 * @param raw - Giá trị thô từ `GOOGLE_PRIVATE_KEY` / Raw env value
 * @returns PEM key hoặc `undefined` / PEM key or undefined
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
 * Tạo client Google Drive v3 đã xác thực qua Service Account.
 * Creates an authenticated Google Drive v3 client via Service Account.
 *
 * @returns Client Drive v3 / Authenticated Drive v3 client
 * @throws {Error} Khi thiếu `GOOGLE_CLIENT_EMAIL` hoặc `GOOGLE_PRIVATE_KEY` / When env vars are missing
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
      'Thiếu GOOGLE_CLIENT_EMAIL hoặc GOOGLE_PRIVATE_KEY. Kiểm tra file .env.',
    );
  }

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: [DRIVE_READONLY_SCOPE],
  });

  return google.drive({ version: 'v3', auth });
}

/**
 * Lấy ID folder Drive chứa file config client.
 * Returns the Drive folder ID that holds client config files.
 *
 * @returns Folder ID từ `DRIVE_FOLDER_ID` / Folder ID from env
 * @throws {Error} Khi thiếu `DRIVE_FOLDER_ID` / When env var is missing
 */
export function getDriveFolderId(): string {
  const folderId = process.env.DRIVE_FOLDER_ID;
  if (!folderId) {
    throw new Error('Thiếu DRIVE_FOLDER_ID. Kiểm tra file .env.');
  }
  return folderId;
}
