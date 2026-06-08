---
name: Google Drive Env Auth
overview: Chuyển toàn bộ project sang xác thực Google Drive API bằng biến môi trường (client_email + private_key), thống nhất với pattern đã có trong overview-direct, loại bỏ phụ thuộc file JSON credentials.
todos:
  - id: create-env-example
    content: Tao .env.example voi GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, DRIVE_FOLDER_ID, PORT
    status: completed
  - id: create-google-drive-config
    content: Tao src/config/google-drive.config.ts — helper getGoogleDriveClient() + getDriveFolderId() + validate env
    status: completed
  - id: refactor-overview-direct
    content: Refactor overview-direct.service.ts dung helper chung
    status: completed
  - id: refactor-drive-service
    content: Migrate drive.service.ts tu keyFile sang helper, bo GOOGLE_APPLICATION_CREDENTIALS
    status: completed
  - id: cleanup-credentials
    content: Them /credentials/ vao .gitignore, xoa drive-service-key.json khoi repo
    status: completed
  - id: update-docs
    content: Cap nhat API_QUICK_REFERENCE.md va IMPLEMENTATION_SUMMARY.md
    status: completed
  - id: verify-endpoints
    content: Test 2 endpoint Drive va Overview Direct sau khi cau hinh .env
    status: completed
isProject: false
---

# Kế hoạch: Google Drive API qua biến môi trường (không dùng file JSON)

## Hiện trạng

```mermaid
flowchart LR
  subgraph current [Hien tai]
    envFile[".env"]
    jsonFile["credentials/drive-service-key.json"]
    overviewSvc["overview-direct.service.ts"]
    driveSvc["drive.service.ts"]
  end
  envFile -->|"GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, DRIVE_FOLDER_ID"| overviewSvc
  envFile -->|"DRIVE_FOLDER_ID"| driveSvc
  jsonFile -->|"GOOGLE_APPLICATION_CREDENTIALS + keyFile"| driveSvc
```

| Thành phần | Cách auth hiện tại |
|---|---|
| [`src/overview-direct/overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts) | Đã dùng `credentials: { client_email, private_key }` từ env |
| [`src/drive/drive.service.ts`](src/drive/drive.service.ts) | Vẫn dùng `keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS` |
| [`.env`](.env) | Đã có `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `DRIVE_FOLDER_ID` |
| [`credentials/drive-service-key.json`](credentials/drive-service-key.json) | File JSON đang tồn tại trong repo (chưa bị gitignore) |

Với Google Drive API (scope `drive.readonly`), **chỉ cần 2 field** từ Service Account JSON:
- `client_email` → `GOOGLE_CLIENT_EMAIL`
- `private_key` → `GOOGLE_PRIVATE_KEY`

Các field khác (`project_id`, `client_id`, `token_uri`...) **không bắt buộc** khi truyền trực tiếp qua `google.auth.GoogleAuth({ credentials })`.

---

## Bước 1: Chuẩn hóa biến môi trường

### Biến bắt buộc

| Biến | Nguồn từ JSON | Mô tả |
|---|---|---|
| `GOOGLE_CLIENT_EMAIL` | `client_email` | Email service account |
| `GOOGLE_PRIVATE_KEY` | `private_key` | Private key PEM (giữ nguyên `\n`) |
| `DRIVE_FOLDER_ID` | — | ID folder Drive chứa file `*_config` |

### Cách trích xuất từ file JSON Google cấp

1. Mở file JSON service account (ví dụ `drive-service-key.json`)
2. Copy giá trị `client_email` → paste vào `.env`
3. Copy toàn bộ `private_key` (từ `-----BEGIN PRIVATE KEY-----` đến `-----END PRIVATE KEY-----`) → đặt trong dấu ngoặc kép, **giữ `\n` dạng literal** (không xuống dòng thật)

Ví dụ format trong `.env`:

```env
GOOGLE_CLIENT_EMAIL=your-sa@project-id.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
DRIVE_FOLDER_ID=1F09GHls2y9m44YAGuq_vek9KoOJpXtv0
```

**Lưu ý format private key theo môi trường:**

| Môi trường | Cách set |
|---|---|
| Local `.env` | Dùng dấu `"..."` + `\n` literal (dotenv tự parse) |
| Docker / K8s Secret | Một dòng, escape `\n`; code đã có `.replace(/\\n/g, '\n')` |
| CI (GitHub Actions) | Set secret dạng một dòng với `\n` |

### Tạo file mẫu

Tạo [`.env.example`](.env.example) (không chứa secret thật):

```env
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
DRIVE_FOLDER_ID=
PORT=3000
```

---

## Bước 2: Tách helper Google Auth dùng chung

Tạo module config nhỏ để tránh duplicate logic giữa 2 service.

**File mới:** [`src/config/google-drive.config.ts`](src/config/google-drive.config.ts)

```typescript
import { google, drive_v3 } from 'googleapis';

const DRIVE_READONLY_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

export function getGoogleDriveClient(): drive_v3.Drive {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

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

export function getDriveFolderId(): string {
  const folderId = process.env.DRIVE_FOLDER_ID;
  if (!folderId) {
    throw new Error('Thiếu DRIVE_FOLDER_ID. Kiểm tra file .env.');
  }
  return folderId;
}
```

**Lợi ích:**
- Validate env ngay khi khởi tạo (fail-fast, thông báo rõ ràng)
- Một chỗ xử lý `private_key` format
- Cả 2 service dùng cùng pattern

---

## Bước 3: Refactor 2 service

### [`src/overview-direct/overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts)

Thay block auth trong constructor (dòng 78–88) bằng:

```typescript
constructor() {
  this.drive = getGoogleDriveClient();
  this.folderId = getDriveFolderId();
}
```

### [`src/drive/drive.service.ts`](src/drive/drive.service.ts)

Thay `keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS` (dòng 14–18) bằng cùng helper:

```typescript
constructor() {
  this.drive = getGoogleDriveClient();
  this.folderId = getDriveFolderId();
}
```

Sau refactor, **xóa hoàn toàn** dependency vào `GOOGLE_APPLICATION_CREDENTIALS`.

---

## Bước 4: Dọn dẹp credentials file JSON

1. Thêm vào [`.gitignore`](.gitignore):
   ```
   /credentials/
   *.json
   !package.json
   !tsconfig*.json
   ```
   (hoặc chỉ `/credentials/` nếu muốn giữ các json config khác)

2. Xóa [`credentials/drive-service-key.json`](credentials/drive-service-key.json) khỏi repo (file chứa private key thật — rủi ro bảo mật nếu đã push lên remote)

3. **Khuyến nghị bảo mật:** Rotate (tạo lại) private key trên Google Cloud Console nếu file JSON đã từng commit lên Git remote

---

## Bước 5: Cập nhật tài liệu

Sửa các file còn reference cách cũ:

- [`API_QUICK_REFERENCE.md`](API_QUICK_REFERENCE.md) — section "Google Drive Issues" (dòng 428–431)
- [`IMPLEMENTATION_SUMMARY.md`](IMPLEMENTATION_SUMMARY.md) — env vars list (dòng 168)

Thay `GOOGLE_APPLICATION_CREDENTIALS` bằng 3 biến mới + link tới `.env.example`.

---

## Bước 6: Kiểm tra Google Cloud / Drive (prerequisite)

Trước khi test API, đảm bảo:

1. **Service Account** đã được tạo trên [Google Cloud Console](https://console.cloud.google.com/) → IAM → Service Accounts
2. **Google Drive API** đã enable cho project
3. **Share folder Drive** với email `GOOGLE_CLIENT_EMAIL` (quyền Viewer là đủ vì scope là `drive.readonly`)
4. Lấy `DRIVE_FOLDER_ID` từ URL folder: `https://drive.google.com/drive/folders/<FOLDER_ID>`

```mermaid
sequenceDiagram
  participant App as NestJS_App
  participant Auth as GoogleAuth
  participant Drive as Drive_API
  participant Folder as Shared_Folder

  App->>Auth: client_email + private_key tu env
  Auth->>Drive: JWT token
  App->>Drive: files.list(folderId, name=client_config)
  Drive->>Folder: Doc quyen SA da duoc share
  Drive-->>App: file metadata + content stream
```

---

## Bước 7: Verify

**Kiểm tra env load:** [`src/main.ts`](src/main.ts) đã gọi `dotenv.config()` trước `NestFactory.create` — đủ cho local dev.

**Test thủ công sau khi cấu hình `.env`:**

```bash
# Drive module
curl "http://localhost:3000/api/config?client_name=<ten_client>"

# Overview direct module
curl "http://localhost:3000/api/overview/direct?client_name=<ten_client>" -o output.json
```

**Lỗi thường gặp:**

| Lỗi | Nguyên nhân | Cách fix |
|---|---|---|
| `invalid_grant` / JWT error | `GOOGLE_PRIVATE_KEY` sai format | Kiểm tra dấu `"..."`, `\n`, không có space thừa |
| `File not found` / empty list | SA chưa được share folder | Share folder với `GOOGLE_CLIENT_EMAIL` |
| `Thiếu GOOGLE_CLIENT_EMAIL...` | Env chưa load | Kiểm tra `.env` ở root, restart server |

---

## Tổng kết thay đổi code

| File | Hành động |
|---|---|
| `src/config/google-drive.config.ts` | **Tạo mới** — helper auth + validate env |
| `src/overview-direct/overview-direct.service.ts` | Refactor dùng helper |
| `src/drive/drive.service.ts` | Migrate từ `keyFile` sang helper |
| `.env.example` | **Tạo mới** — template không secret |
| `.gitignore` | Thêm `/credentials/` |
| `credentials/drive-service-key.json` | **Xóa** khỏi repo |
| `API_QUICK_REFERENCE.md`, `IMPLEMENTATION_SUMMARY.md` | Cập nhật docs |

Không cần thêm package mới (`googleapis`, `dotenv` đã có trong [`package.json`](package.json)).
