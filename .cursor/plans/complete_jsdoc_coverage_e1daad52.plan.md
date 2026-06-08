---
name: Complete JSDoc Coverage
overview: "Bổ sung JSDoc đầy đủ (song ngữ: mô tả tiếng Việt + tag tiếng Anh ngắn) cho toàn bộ code liên quan từ hai plan Google Drive env auth và split overview-direct service — khoảng 18 file TypeScript, không đổi logic runtime."
todos:
  - id: jsdoc-types-utils
    content: JSDoc cho types/overview-direct.types.ts va utils/overview.utils.ts
    status: completed
  - id: jsdoc-google-config
    content: JSDoc cho google-drive.config.ts (env auth, normalizePrivateKey, @example)
    status: completed
  - id: jsdoc-domain-core
    content: JSDoc cho resolvers, grouping, field-reference, loader, parser
    status: completed
  - id: jsdoc-mappers-builder
    content: JSDoc cho 4 mappers + overview-export.builder.ts
    status: completed
  - id: jsdoc-entry-points
    content: JSDoc cho overview-direct service/controller/module + drive service/controller
    status: completed
  - id: jsdoc-verify
    content: yarn build xac nhan khong loi sau khi them comment
    status: completed
isProject: false
---

# Kế hoạch: Hoàn thiện JSDoc cho Google Drive + Overview Direct

## Phạm vi

Hai plan đã triển khai xong code nhưng **chưa có JSDoc**. Cần document các file sau:

| Nhóm | File |
|---|---|
| **Config (plan auth)** | [`src/config/google-drive.config.ts`](src/config/google-drive.config.ts) |
| **Drive module** | [`src/drive/drive.service.ts`](src/drive/drive.service.ts), [`src/drive/drive.controller.ts`](src/drive/drive.controller.ts) |
| **Overview Direct — entry** | [`overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts), [`overview-direct.controller.ts`](src/overview-direct/overview-direct.controller.ts), [`overview-direct.module.ts`](src/overview-direct/overview-direct.module.ts) |
| **Overview Direct — domain** | 12 file con trong `types/`, `utils/`, `loaders/`, `parsers/`, `grouping/`, `field-reference/`, `resolvers/`, `mappers/`, `builders/` |

**Không nằm trong scope:** `drive.module.ts`, test files, markdown docs (`.env.example`, `API_QUICK_REFERENCE.md` đã có nội dung riêng).

## Chuẩn JSDoc (song ngữ)

Mỗi symbol public dùng format thống nhất:

```typescript
/**
 * Tải workbook `{clientName}_config` từ Google Drive.
 * Loads the client config workbook from Drive.
 *
 * @param drive - Authenticated Drive v3 client
 * @param folderId - ID folder chứa file config / Drive folder ID
 * @param clientName - Tên client (không kèm `_config`) / Client name without suffix
 * @returns Workbook XLSX và tên file gốc / Parsed workbook and source file name
 * @throws {HttpException} NOT_FOUND nếu không tìm thấy file / When config file is missing
 */
```

**Quy tắc:**

- Dòng 1–2: mô tả tiếng Việt (business context) + dòng tiếng Anh ngắn
- Tags tiêu chuẩn: `@param`, `@returns`, `@throws`, `@see`, `@example` (khi cần)
- Interface/type: JSDoc trên symbol + `@property` cho field quan trọng (bỏ qua field hiển nhiên như `order`)
- Hàm private nội bộ (`normalizePrivateKey`): document ngắn, không cần `@example`
- NestJS class: JSDoc trên class + method public
- **Không sửa logic**, chỉ thêm comment

**Tham chiếu style hiện có:** [`src/types/config.types.ts`](src/types/config.types.ts) (file header), [`src/services/config-validation.service.ts`](src/services/config-validation.service.ts) (method one-liner — sẽ nâng cấp lên bilingual đầy đủ hơn cho module mới).

**Lưu ý tsconfig:** [`tsconfig.json`](tsconfig.json) có `"removeComments": true` — JSDoc phục vụ IDE hover và đọc source, không xuất ra `dist/`. Không cần đổi tsconfig cho task này.

---

## Chi tiết theo file

### 1. Google Drive config — [`src/config/google-drive.config.ts`](src/config/google-drive.config.ts)

| Symbol | Nội dung JSDoc |
|---|---|
| File header | Module auth dùng chung; env vars bắt buộc; link logic từ [plan auth](.cursor/plans/google_drive_env_auth_0efba035.plan.md) |
| `DRIVE_READONLY_SCOPE` | Scope JWT readonly |
| `normalizePrivateKey()` | Xử lý `\n` literal, trim quotes — bảng format key từ plan (local `.env`, Docker, CI) |
| `getGoogleDriveClient()` | Tạo `drive_v3.Drive`; `@throws Error` khi thiếu env; `@example` snippet env |
| `getDriveFolderId()` | Đọc `DRIVE_FOLDER_ID`; `@throws Error` khi thiếu |

### 2. Drive module

**[`drive.service.ts`](src/drive/drive.service.ts)**

- Class `DriveService`: orchestration tải config, extract 3 sheets mapping
- `getClientConfig(clientName)`: flow Drive → XLSX → JSON export; sheets `Model_Mapping`, `Shop_Mapping`, `Label_Config`; output path `exports/{client}_config.json`
- `readStreamToBuffer()`: private helper — doc ngắn

**[`drive.controller.ts`](src/drive/drive.controller.ts)**

- Class + `@Get()`: endpoint `GET /api/config?client_name=...`; `@throws BadRequestException`

### 3. Overview Direct — types [`types/overview-direct.types.ts`](src/overview-direct/types/overview-direct.types.ts)

File header mô tả pipeline export JSON.

| Interface | Mô tả chính |
|---|---|
| `OverviewDirectExport` | Payload JSON đầy đủ |
| `DirectColumn` | Nhóm G1 — cột direct; optional `transform`, `mapping_table` |
| `MappingColumn` | Nhóm G2 |
| `LabelColumn` | Nhóm G3 |
| `ComputingColumn` | Nhóm G4 + `formula_params` |
| `FormulaParams` | Biến đã resolve + công thức |
| `OverviewDirectResult` | Response service (file + payload) |
| `OverviewRawRow` | Row sau parse, key snake_case |
| `GroupedOverviewRows` | Kết quả phân nhóm G1–G4 |

### 4. Utils [`utils/overview.utils.ts`](src/overview-direct/utils/overview.utils.ts)

| Hàm | Doc đặc biệt |
|---|---|
| `toSnakeCase` | Quy tắc normalize (camelCase, ký tự đặc biệt) |
| `toBoolean` | Sheet dùng `'Y'`/`'y'` → `true` |
| `normalizeHeaders` | Dedup header trùng → suffix `_2`, `_3` |
| `findSheetName` | Case-insensitive match |
| `readStreamToBuffer` | Aggregate stream từ Drive API |

### 5. Loader [`loaders/overview-workbook.loader.ts`](src/overview-direct/loaders/overview-workbook.loader.ts)

- `loadClientConfigWorkbook`: query `name = '{client}_config'`; Google Sheets export vs binary get; `@throws HttpException NOT_FOUND`

### 6. Parser [`parsers/overview-sheet.parser.ts`](src/overview-direct/parsers/overview-sheet.parser.ts)

- `parseSheetToSnakeCaseRows`: `range: 2`, header row 1, filter empty rows; output `OverviewRawRow[]`

### 7. Grouping [`grouping/overview-row.grouper.ts`](src/overview-direct/grouping/overview-row.grouper.ts)

- `getOverviewGroupKey`: regex `^G([1-4])` trên cột `group`
- `groupOverviewRows`: map G1→direct, G2→mapping, G3→label, G4→computing (bảng mapping trong JSDoc)

### 8. Field reference [`field-reference/field-reference-map.builder.ts`](src/overview-direct/field-reference/field-reference-map.builder.ts)

- `buildFieldReferenceMap`: dictionary `output_field_name` → resolved field; ưu tiên `source_field`, fallback `resolveOutputField`; dùng cho computing formulas

### 9. Resolvers [`resolvers/overview-field.resolver.ts`](src/overview-direct/resolvers/overview-field.resolver.ts)

| Hàm | Logic cần ghi |
|---|---|
| `resolveOutputField` | Ưu tiên `output_field` explicit → snake_case |
| `resolveDirectType` | Return 1/2/3: type 1 product_item, type 2 date/shard, type 3 mapping |
| `resolveMappingTable` | Heuristic model/shop/label → table name |

### 10. Mappers (4 file)

Mỗi file: file header + hàm public với `@param rows` và mô tả output group.

- [`direct-column.mapper.ts`](src/overview-direct/mappers/direct-column.mapper.ts) — `mapDirectColumns`: branch theo `resolveDirectType`
- [`mapping-column.mapper.ts`](src/overview-direct/mappers/mapping-column.mapper.ts) — suffix `_mapping` → `_id`
- [`label-column.mapper.ts`](src/overview-direct/mappers/label-column.mapper.ts) — prefix `label_` → `source_field: 'labels'`
- [`computing-column.mapper.ts`](src/overview-direct/mappers/computing-column.mapper.ts) — parse formula, tokenize, resolve qua `fieldMap`

### 11. Builder [`builders/overview-export.builder.ts`](src/overview-direct/builders/overview-export.builder.ts)

- `buildOverviewDirectExport`: pipeline thuần (no I/O) — diagram thứ tự 4 bước từ [plan split](.cursor/plans/split_overview_direct_service_e5368d22.plan.md):

```mermaid
flowchart LR
  rows[normalizedRows] --> refMap[buildFieldReferenceMap]
  rows --> group[groupOverviewRows]
  group --> mappers[4 mappers]
  refMap --> computing[mapComputingColumns]
  mappers --> payload[OverviewDirectExport]
  computing --> payload
```

### 12. Service + Controller + Module

**[`overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts)**

- Class: facade orchestration
- `createOverviewDirectGroup`: sequence Load → Parse → Build → Write `exports/{client}_overview_direct.json`

**[`overview-direct.controller.ts`](src/overview-direct/overview-direct.controller.ts)**

- `GET /api/overview/direct?client_name=...` → download JSON

**[`overview-direct.module.ts`](src/overview-direct/overview-direct.module.ts)**

- Module header ngắn (providers, controllers)

---

## Luồng document tổng thể

```mermaid
flowchart TB
  subgraph auth [Google Drive Auth]
    config[google-drive.config.ts]
  end
  subgraph driveMod [Drive Module]
    driveSvc[DriveService]
    driveCtrl[DriveController]
  end
  subgraph overview [Overview Direct]
    svc[OverviewDirectService]
    loader[loader]
    parser[parser]
    builder[builder]
    sub[utils types mappers resolvers grouping field-ref]
  end
  config --> driveSvc
  config --> svc
  driveCtrl --> driveSvc
  svc --> loader --> parser --> builder
  builder --> sub
```

---

## Thứ tự triển khai

1. **Chuẩn + types/utils** — nền tảng, nhiều file import lẫn nhau
2. **google-drive.config.ts** — auth doc + `@example` env
3. **Resolvers + grouping + field-reference** — business rules cần doc kỹ nhất
4. **Loaders, parsers, mappers, builder** — pipeline domain
5. **Services + controllers + module** — entry points, `@see` link tới helper
6. **Verify:** `yarn build` (đảm bảo comment không gây lỗi syntax)

---

## Tiêu chí hoàn thành

- Mọi `export` public trong 18 file đều có JSDoc bilingual
- Interface/type có mô tả + `@property` cho field domain (group, formula, mapping)
- Hàm throw error có `@throws` với HTTP status / Error message
- Không thay đổi behavior, signature, hay import
- `yarn build` pass
