---
name: Split Overview Direct Service
overview: Tách `overview-direct.service.ts` (~496 dòng) thành module con theo từng trách nhiệm (types, load Drive, parse sheet, group rows, map cột, build export). Service chính chỉ còn orchestration + ghi file; API và output JSON không đổi.
todos:
  - id: extract-types-utils
    content: Tao types/overview-direct.types.ts va utils/overview.utils.ts
    status: pending
  - id: extract-loader-parser-grouper
    content: Tao loaders/, parsers/, grouping/, resolvers/, field-reference/
    status: pending
  - id: extract-mappers-builder
    content: Tao 4 mappers + overview-export.builder.ts
    status: pending
  - id: thin-service
    content: Rut gon overview-direct.service.ts chi con orchestration
    status: pending
  - id: verify-build-output
    content: yarn build + test endpoint, dam bao JSON output khong doi
    status: pending
isProject: false
---

# Kế hoạch: Tách `overview-direct.service.ts` thành nhiều file nhỏ

## Hiện trạng

[`src/overview-direct/overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts) đang gom **7 nhóm trách nhiệm** trong một class:

```mermaid
flowchart TB
  subgraph service [OverviewDirectService ~496 lines]
    orch[createOverviewDirectGroup]
    drive[Drive search + download]
    parse[parseSheetToSnakeCaseRows]
    group[groupOverviewRows G1-G4]
    refMap[fieldReferenceMap]
    mappers[direct / mapping / label / computing]
    utils[toSnakeCase toBoolean resolvers stream]
    export[write JSON exports]
  end
  orch --> drive --> parse --> refMap --> group --> mappers --> export
```

| Dòng (xấp xỉ) | Trách nhiệm |
|---|---|
| 9–72 | Interfaces/types |
| 84–191 | Orchestration: Drive → workbook → payload → file |
| 193–215 | Parse sheet Overview → rows snake_case |
| 217–245 | Nhóm hàng theo G1–G4 |
| 126–147, 247–392 | Map từng loại cột + field reference cho computing |
| 394–441 | Resolver: output field, direct type, mapping table |
| 443–495 | Utils: boolean, snake_case, sheet name, stream buffer |

[`overview-direct.controller.ts`](src/overview-direct/overview-direct.controller.ts) và [`overview-direct.module.ts`](src/overview-direct/overview-direct.module.ts) **không cần đổi API** — vẫn inject `OverviewDirectService`.

---

## Cấu trúc thư mục đề xuất

```
src/overview-direct/
  overview-direct.controller.ts      # giữ nguyên
  overview-direct.module.ts          # giữ nguyên (chỉ 1 provider)
  overview-direct.service.ts         # ~70 dòng — orchestration
  types/
    overview-direct.types.ts
  loaders/
    overview-workbook.loader.ts
  parsers/
    overview-sheet.parser.ts
  grouping/
    overview-row.grouper.ts
  field-reference/
    field-reference-map.builder.ts
  resolvers/
    overview-field.resolver.ts
  mappers/
    direct-column.mapper.ts
    mapping-column.mapper.ts
    label-column.mapper.ts
    computing-column.mapper.ts
  builders/
    overview-export.builder.ts
  utils/
    overview.utils.ts
```

**Nguyên tắc:** dùng **pure functions** (export function), không thêm `@Injectable()` cho từng mapper — đủ để đọc/dễ test, module Nest không phình. `OverviewDirectService` gọi các hàm này như facade.

---

## Chi tiết từng file

### 1. [`types/overview-direct.types.ts`](src/overview-direct/types/overview-direct.types.ts)

Di chuyển toàn bộ interfaces hiện có + thêm type dùng nội bộ:

- `OverviewDirectExport`, `DirectColumn`, `MappingColumn`, `LabelColumn`, `ComputingColumn`, `FormulaParams`, `OverviewDirectResult`
- `OverviewRawRow = Record<string, unknown>` (thay `Record<string, any>`)
- `GroupedOverviewRows` — shape trả về của grouper

### 2. [`utils/overview.utils.ts`](src/overview-direct/utils/overview.utils.ts)

| Hàm | Nguồn hiện tại |
|---|---|
| `toSnakeCase` | dòng 474–481 |
| `toBoolean` | dòng 443–448 |
| `normalizeHeaders` | dòng 462–471 |
| `findSheetName` | dòng 484–486 |
| `readStreamToBuffer` | dòng 488–494 |

### 3. [`loaders/overview-workbook.loader.ts`](src/overview-direct/loaders/overview-workbook.loader.ts)

Tách logic Drive (dòng 85–116) thành hàm:

```typescript
export async function loadClientConfigWorkbook(
  drive: drive_v3.Drive,
  folderId: string,
  clientName: string,
): Promise<{ workbook: XLSX.WorkBook; configFileName: string }>
```

- Giữ nguyên query `name = '${clientName}_config'`
- Giữ export Google Sheets vs `files.get` media
- Ném `HttpException` NOT_FOUND khi không có file (message giữ nguyên)

### 4. [`parsers/overview-sheet.parser.ts`](src/overview-direct/parsers/overview-sheet.parser.ts)

- `parseSheetToSnakeCaseRows(sheet)` — logic dòng 193–215, dùng `normalizeHeaders` + `toSnakeCase` từ utils

### 5. [`grouping/overview-row.grouper.ts`](src/overview-direct/grouping/overview-row.grouper.ts)

- `getOverviewGroupKey` — dòng 451–459
- `groupOverviewRows(rows)` — dòng 217–245

### 6. [`field-reference/field-reference-map.builder.ts`](src/overview-direct/field-reference/field-reference-map.builder.ts)

- `buildFieldReferenceMap(normalizedRows)` — logic vòng lặp dòng 126–147
- Dùng `resolveOutputField` từ resolvers

### 7. [`resolvers/overview-field.resolver.ts`](src/overview-direct/resolvers/overview-field.resolver.ts)

| Hàm | Dòng |
|---|---|
| `resolveOutputField` | 410–417 |
| `resolveDirectType` | 394–407 |
| `resolveMappingTable` | 420–440 |

Tất cả import `toSnakeCase` từ utils.

### 8. [`mappers/*.mapper.ts`](src/overview-direct/mappers/) — 4 file

Mỗi file export **một** hàm public, copy nguyên logic map hiện tại:

| File | Hàm | Phụ thuộc |
|---|---|---|
| `direct-column.mapper.ts` | `mapDirectColumns(rows)` | resolvers |
| `mapping-column.mapper.ts` | `mapMappingColumns(rows)` | resolvers, toSnakeCase |
| `label-column.mapper.ts` | `mapLabelColumns(rows)` | resolvers, toSnakeCase |
| `computing-column.mapper.ts` | `mapComputingColumns(rows, fieldMap)` | resolvers, toSnakeCase |

### 9. [`builders/overview-export.builder.ts`](src/overview-direct/builders/overview-export.builder.ts)

Hàm trung tâm gom pipeline domain (không I/O):

```typescript
export function buildOverviewDirectExport(
  workbook: XLSX.WorkBook,
  configFileName: string,
  overviewSheetName: string,
  normalizedRows: OverviewRawRow[],
): OverviewDirectExport
```

Thứ tự bên trong (giữ nguyên như hiện tại):

1. `buildFieldReferenceMap(normalizedRows)`
2. `groupOverviewRows(normalizedRows)`
3. Gọi 4 mapper
4. Tính `row_count` và assemble payload (dòng 157–169)

### 10. [`overview-direct.service.ts`](src/overview-direct/overview-direct.service.ts) — mỏng

Sau refactor chỉ còn:

```typescript
@Injectable()
export class OverviewDirectService {
  private readonly drive = getGoogleDriveClient();
  private readonly folderId = getDriveFolderId();

  async createOverviewDirectGroup(clientName: string): Promise<OverviewDirectResult> {
    try {
      const { workbook, configFileName } = await loadClientConfigWorkbook(...);
      const overviewSheetName = findSheetName(workbook.SheetNames, 'Overview');
      if (!overviewSheetName) throw new HttpException(...);

      const normalizedRows = parseSheetToSnakeCaseRows(workbook.Sheets[overviewSheetName]);
      const payload = buildOverviewDirectExport(workbook, configFileName, overviewSheetName, normalizedRows);

      // mkdir exports + writeFile + return (giữ nguyên)
    } catch (error) { /* giữ nguyên */ }
  }
}
```

Ước lượng **~70–90 dòng** — dễ đọc luồng end-to-end.

---

## Luồng sau refactor

```mermaid
sequenceDiagram
  participant Ctrl as Controller
  participant Svc as OverviewDirectService
  participant Loader as overview-workbook.loader
  participant Parser as overview-sheet.parser
  participant Builder as overview-export.builder
  participant FS as filesystem

  Ctrl->>Svc: createOverviewDirectGroup(clientName)
  Svc->>Loader: loadClientConfigWorkbook
  Loader-->>Svc: workbook + configFileName
  Svc->>Parser: parseSheetToSnakeCaseRows
  Parser-->>Svc: normalizedRows
  Svc->>Builder: buildOverviewDirectExport
  Builder-->>Svc: payload
  Svc->>FS: write exports JSON
  Svc-->>Ctrl: OverviewDirectResult
```

---

## Phạm vi không đổi (regression)

- Endpoint: `GET /api/overview/direct?client_name=...`
- Tên file output: `{clientName}_overview_direct.json`
- Cấu trúc JSON `payload` (field names, logic G1–G4, formula resolving)
- Thông báo lỗi tiếng Việt hiện có

**Verify sau refactor:**

```bash
yarn build
# So sánh output trước/sau với cùng client_name (vd. danone)
curl "http://localhost:3000/api/overview/direct?client_name=danone" -o after.json
# diff với file exports/danone_overview_direct.json đã có (nếu cùng input Drive)
```

---

## Tùy chọn (ngoài scope mặc định)

Logic tải file Drive **trùng** với [`src/drive/drive.service.ts`](src/drive/drive.service.ts) (search + export/get + `readStreamToBuffer`). Có thể giai đoạn 2 tách `src/drive/drive-workbook.loader.ts` dùng chung — **không bắt buộc** cho task này để tránh đụng `DriveService`.

---

## Thứ tự triển khai đề xuất

1. Tạo `types/` + `utils/` (không đổi hành vi)
2. Tách `loaders/`, `parsers/`, `grouping/`, `resolvers/`
3. Tách 4 `mappers/` + `field-reference-map.builder`
4. Tạo `overview-export.builder.ts`
5. Rút gọn `overview-direct.service.ts`
6. `yarn build` + test endpoint + so sánh JSON output

Không cần sửa controller, module, hay thêm dependency npm.
