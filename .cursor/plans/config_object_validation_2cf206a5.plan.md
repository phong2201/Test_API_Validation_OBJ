---
name: Config Object Validation
overview: "Plan gốc (superseded): validation từng gộp vào `/api/config-object`. Hiện validator thuần dùng nội bộ; response format ECA do `export-template` adapter quyết định qua `GET eca/export-template/validate-config`."
todos:
  - id: create-validator
    content: Tạo config-object.validator.ts với flattenOutputColumns, isEmptyValue, validateConfigObject
    status: completed
  - id: wire-modules
    content: Export MappingLookupService và import MappingLookupModule vào ConfigObjectModule
    status: completed
  - id: update-service
    content: Thêm buildAndValidateConfigObject() trong ConfigObjectService — validate → mapping lookup → return
    status: completed
  - id: update-controller
    content: "Cập nhật ConfigObjectController: 422 JSON khi lỗi, download khi hợp lệ"
    status: completed
  - id: add-tests
    content: Viết unit tests cho validator với các case lỗi/hợp lệ
    status: in_progress
isProject: false
---

# Tích hợp Validation Config Object vào `/api/config-object`

> **Superseded:** `buildAndValidateConfigObject()` đã revert theo [split plan](.cursor/plans/split_config_validation_api_9589650b.plan.md). Validation expose qua ECA `validate-config`; `POST export` trả `job_id`.

## ECA Context

Validator thuần tại [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts) không đổi. Module [`src/export-template/`](src/export-template/) map kết quả sang:

- Success: `{ message: "Configuration is valid!" }`
- Error: `{ error_messages: string[] }` (từ `validation.errors[].message`)

Param ECA dùng `config` / `config_code` (full Drive filename, vd. `mithacare_config`) thay `client_name`.

## Bối cảnh hiện tại (plan gốc)

- Config Object được build từ sheet Overview thành 4 nhóm: `direct_columns`, `mapping_columns`, `label_columns`, `computing_columns` ([`src/config-object/types/config-object.types.ts`](src/config-object/types/config-object.types.ts))
- Endpoint hiện tại [`GET /api/config-object?client_name=...`](src/config-object/config-object.controller.ts) chỉ build + download file, **không validate**
- Types validation đã có tại [`src/config-object/types/validation.types.ts`](src/config-object/types/validation.types.ts) nhưng **chưa có service/validator**
- Mapping lookup đã sẵn sàng tại [`MappingLookupService.getMappingLookup()`](src/mapping-lookup/mapping-lookup.service.ts) — **gọi nội bộ**, không tạo API mới

## Luồng mới (tích hợp vào endpoint build)

```mermaid
flowchart TD
  Request["GET /api/config-object?client_name=..."]
  Build["ConfigObjectService.buildConfigObject()"]
  Validate["ConfigObjectValidator.validate()"]
  Error["HTTP 422 JSON errors"]
  Lookup["MappingLookupService.getMappingLookup()"]
  Download["res.download config_object.json"]

  Request --> Build --> Validate
  Validate -->|invalid| Error
  Validate -->|valid| Lookup --> Download
```

**Response khi lỗi (422):** JSON với `success: false`, `valid: false`, `validation.errors[]` — **không download file**

**Response khi hợp lệ:** Gọi mapping lookup (ghi `exports/{client}_mapping_lookup.json`), rồi download `exports/{client}_config_object.json` như hiện tại

## Quy tắc validation (chỉ output fields, không source)

Tạo helper `flattenOutputColumns(config)` gom 4 mảng thành danh sách có path rõ ràng (vd. `mapping_columns[2].output_field`) để báo lỗi.

| Rule | Logic | Severity |
|------|-------|----------|
| Config không rỗng | `config_name`, `sheet_name` không null/empty; `row_count > 0` | error |
| Ít nhất 1 output column | Tổng 4 mảng >= 1 | error |
| `output_group` hợp lệ | Chỉ `direct` \| `mapping` \| `label` \| `computing` | error |
| Output field names | Mỗi cột: `output_name` và `output_field` không null/empty/`—`/`-` | error |
| Thiếu Sheet Mapping | Với cột `mapping`/`label`: `mapping_sheet` phải khớp sheet trong `available_sheets` (case-insensitive). Map key → tên sheet: `model_mapping`→`Model_Mapping`, `shop_mapping`→`Shop_Mapping`, `label_config`→`Label_Config` | error |

**Không validate** (theo yêu cầu "ko phải source"): `source_field`, `mapping_field`, `transform`, `formula_params`, `mapping_table`.

Giá trị rỗng: `null`, `undefined`, `""`, `"—"`, `"-"` (dùng helper `isEmptyValue()`).

Ví dụ lỗi:

```json
{
  "field": "mapping_columns[0].output_field",
  "message": "output_field không được để trống",
  "severity": "error"
}
```

```json
{
  "field": "mapping_columns[1].mapping_sheet",
  "message": "Thiếu sheet mapping: model_mapping (Model_Mapping không tồn tại trong workbook)",
  "severity": "error"
}
```

## Files cần tạo / sửa

### 1. Tạo validator thuần (không I/O)

**[`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts)**

- `flattenOutputColumns(config: ConfigObject)` — gom 4 nhóm
- `isEmptyValue(value: unknown): boolean`
- `validateConfigObject(config: ConfigObject): ValidationResult` — trả về type có sẵn trong [`validation.types.ts`](src/config-object/types/validation.types.ts)
- Dùng `findSheetName()` từ [`config-object.utils.ts`](src/config-object/utils/config-object.utils.ts) để so khớp sheet

### 2. Cập nhật service orchestration

**[`src/config-object/config-object.service.ts`](src/config-object/config-object.service.ts)**

- Inject `MappingLookupService`
- Thêm method `buildAndValidateConfigObject(clientName)`:
  1. Gọi `buildConfigObject()` (logic hiện tại)
  2. Gọi `validateConfigObject(payload)`
  3. Nếu `!valid` → throw `HttpException` 422 kèm body validation
  4. Nếu valid → gọi `this.mappingLookupService.getMappingLookup(clientName)`
  5. Return `ConfigObjectBuildResult` như cũ

### 3. Cập nhật controller

**[`src/config-object/config-object.controller.ts`](src/config-object/config-object.controller.ts)**

- Đổi gọi `buildAndValidateConfigObject()` thay vì `buildConfigObject()`
- Khi catch `HttpException` 422 → trả JSON (không download)
- Khi valid → `res.download()` như hiện tại

### 4. Wiring module

**[`src/mapping-lookup/mapping-lookup.module.ts`](src/mapping-lookup/mapping-lookup.module.ts)** — thêm `exports: [MappingLookupService]`

**[`src/config-object/config-object.module.ts`](src/config-object/config-object.module.ts)** — `imports: [MappingLookupModule]`

### 5. Unit tests

**[`src/config-object/validators/config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts)**

Test cases:
- Config rỗng / thiếu output columns
- `output_name`/`output_field` empty
- `output_group` invalid (mock defensive)
- Thiếu sheet mapping khi có `mapping_columns`
- Config hợp lệ (dùng fixture từ [`exports/danone_config_object.json`](exports/danone_config_object.json))

## Response mẫu

**Lỗi validation (422):**

```json
{
  "success": false,
  "valid": false,
  "validation": {
    "valid": false,
    "errorCount": 2,
    "warningCount": 0,
    "errors": [
      { "field": "mapping_columns[0].output_field", "message": "...", "severity": "error" }
    ],
    "warnings": []
  }
}
```

**Hợp lệ:** HTTP 200 + file download `{client}_config_object.json` (mapping lookup đã được build ngầm)

## Phạm vi ngoài (không làm trong plan này)

- Job Tracker / async job (`jobId`) — types có `jobId` nhưng user chọn tích hợp sync vào endpoint build
- Warning snake_case cho `output_field` — có thể thêm sau
- Validate `source_field` / `mapping_field` — user yêu cầu bỏ qua
