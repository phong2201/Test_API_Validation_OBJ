---
name: Split Config Validation API
overview: "Tách validation ra khỏi endpoint build config object: `/api/config-object` chỉ build + download, `/api/mapping-lookup` giữ nguyên, và thêm module/controller riêng `GET /api/config-validation` trả JSON validation (422 khi lỗi, 200 khi hợp lệ). Validator đã có — chủ yếu refactor wiring và tách orchestration."
todos:
  - id: revert-config-object
    content: "Revert ConfigObjectController/Service/Module: build-only, bỏ MappingLookup dependency và buildAndValidateConfigObject()"
    status: completed
  - id: export-config-service
    content: Export ConfigObjectService từ ConfigObjectModule để module validation có thể inject
    status: completed
  - id: create-validation-module
    content: "Tạo config-validation module: service (build + validate), controller GET /api/config-validation, wire vào AppModule"
    status: completed
  - id: finish-validator-tests
    content: Hoàn thiện validator spec + thêm smoke test cho ConfigValidationService/Controller
    status: in_progress
isProject: false
---

# Tách Config Object và Config Validation thành API riêng

## Bối cảnh

Plan cũ ([`.cursor/plans/config_object_validation_2cf206a5.plan.md`](.cursor/plans/config_object_validation_2cf206a5.plan.md)) đã **gộp** validation + mapping lookup vào `GET /api/config-object` qua `buildAndValidateConfigObject()`. Code hiện tại:

```93:110:src/config-object/config-object.service.ts
async buildAndValidateConfigObject(clientName: string): Promise<ConfigObjectBuildResult> {
  const result = await this.buildConfigObject(clientName);
  const validation = validateConfigObject(result.payload);
  if (!validation.valid) {
    throw new HttpException({ success: false, valid: false, validation }, HttpStatus.UNPROCESSABLE_ENTITY);
  }
  await this.mappingLookupService.getMappingLookup(clientName);
  return result;
}
```

```35:36:src/config-object/config-object.controller.ts
const result = await this.configObjectService.buildAndValidateConfigObject(clientName);
return res.download(result.file_path, result.file_name);
```

**Mục tiêu mới:** 3 API độc lập, không gọi chéo ngầm.

```mermaid
flowchart LR
  subgraph apis [3 API độc lập]
    CO["GET /api/config-object"]
    ML["GET /api/mapping-lookup"]
    CV["GET /api/config-validation"]
  end

  CO --> BuildOnly["buildConfigObject() → download JSON"]
  ML --> LookupOnly["getMappingLookup() → download JSON"]
  CV --> ValidateOnly["buildConfigObject() → validate → JSON response"]
```

| API | Route | Hành vi | Response |
|-----|-------|---------|----------|
| Config Object | `GET /api/config-object?client_name=...` | Build từ Drive → ghi `exports/{client}_config_object.json` | HTTP 200 + file download |
| Mapping Lookup | `GET /api/mapping-lookup?client_name=...` | Build mapping index (đã có) | HTTP 200 + file download |
| Config Validation | `GET /api/config-validation?client_name=...` | Build config → validate output fields | JSON (422 nếu lỗi, 200 nếu hợp lệ) |

## Phần đã xong (giữ nguyên)

Validator thuần đã implement tại [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts):
- `flattenOutputColumns()`, `isEmptyValue()`, `validateConfigObject()`
- Unit tests tại [`src/config-object/validators/config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts)

Types tại [`src/config-object/types/validation.types.ts`](src/config-object/types/validation.types.ts) — dùng `ConfigValidationResponse` cho response API mới.

## Thay đổi cần làm

### 1. Revert `/api/config-object` về build-only

**[`src/config-object/config-object.controller.ts`](src/config-object/config-object.controller.ts)**
- Gọi lại `buildConfigObject()` thay vì `buildAndValidateConfigObject()`
- Cập nhật JSDoc: endpoint chỉ build + download, không validate

**[`src/config-object/config-object.service.ts`](src/config-object/config-object.service.ts)**
- Xóa method `buildAndValidateConfigObject()`
- Xóa inject `MappingLookupService` và import liên quan
- Xóa import `validateConfigObject` (validation chuyển sang module mới)

**[`src/config-object/config-object.module.ts`](src/config-object/config-object.module.ts)**
- Xóa `imports: [MappingLookupModule]` — config-object không còn phụ thuộc mapping-lookup

### 2. Tạo module Config Validation riêng

Cấu trúc mới:

```
src/config-validation/
  config-validation.module.ts
  config-validation.controller.ts
  config-validation.service.ts
  config-validation.controller.spec.ts   (optional smoke)
```

**[`src/config-validation/config-validation.service.ts`](src/config-validation/config-validation.service.ts)**

```typescript
async validateClientConfig(clientName: string): Promise<ConfigValidationResponse> {
  const result = await this.configObjectService.buildConfigObject(clientName);
  const validation = validateConfigObject(result.payload);

  if (!validation.valid) {
    throw new HttpException(
      { success: false, valid: false, validation },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }

  return {
    success: true,
    valid: true,
    validation,
    config: {
      config_name: result.payload.config_name,
      row_count: result.payload.row_count,
      file_name: result.file_name,
    },
  };
}
```

- Inject `ConfigObjectService` (reuse build pipeline, không duplicate Drive/parse logic)
- Import `validateConfigObject` từ [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts)

**[`src/config-validation/config-validation.controller.ts`](src/config-validation/config-validation.controller.ts)**

- Route: `@Controller('api/config-validation')`
- `GET ?client_name=...` → gọi service → trả JSON (không `res.download`)
- `BadRequestException` khi thiếu `client_name` (giống pattern các controller khác)

**[`src/config-validation/config-validation.module.ts`](src/config-validation/config-validation.module.ts)**

- `imports: [ConfigObjectModule]` — cần export `ConfigObjectService` từ config-object module
- `controllers: [ConfigValidationController]`
- `providers: [ConfigValidationService]`

**[`src/config-object/config-object.module.ts`](src/config-object/config-object.module.ts)** — thêm `exports: [ConfigObjectService]`

**[`src/app.module.ts`](src/app.module.ts)** — import `ConfigValidationModule`

### 3. Response mẫu Config Validation

**Lỗi (422):**

```json
{
  "success": false,
  "valid": false,
  "validation": {
    "valid": false,
    "errorCount": 1,
    "warningCount": 0,
    "errors": [
      { "field": "mapping_columns[0].output_field", "message": "...", "severity": "error" }
    ],
    "warnings": []
  }
}
```

**Hợp lệ (200):**

```json
{
  "success": true,
  "valid": true,
  "validation": {
    "valid": true,
    "errorCount": 0,
    "warningCount": 0,
    "errors": [],
    "warnings": []
  },
  "config": {
    "config_name": "danone_config",
    "row_count": 42,
    "file_name": "danone_config_object.json"
  }
}
```

Quy tắc validation **không đổi** (chỉ output fields, không source) — xem plan cũ mục "Quy tắc validation".

### 4. Tests

- **Giữ nguyên** [`config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts) — đánh dấu todo `add-tests` là completed
- **Thêm** smoke test cho `ConfigValidationService` / `ConfigValidationController` (mock `ConfigObjectService`, assert 422 vs 200 response shape)
- Không cần e2e Drive trong scope này

## Luồng client đề xuất (sau khi tách)

```mermaid
sequenceDiagram
  participant Client
  participant Validate as /api/config-validation
  participant Build as /api/config-object
  participant Lookup as /api/mapping-lookup

  Client->>Validate: GET ?client_name=danone
  alt invalid
    Validate-->>Client: 422 JSON errors
  else valid
    Validate-->>Client: 200 JSON ok
    Client->>Build: GET ?client_name=danone
    Build-->>Client: download config_object.json
    Client->>Lookup: GET ?client_name=danone
    Lookup-->>Client: download mapping_lookup.json
  end
```

Client tự quyết định thứ tự gọi; server **không** tự trigger mapping lookup khi build hoặc validate.

## Phạm vi ngoài

- Job Tracker / async `jobId` trong `ConfigValidationResponse`
- Warning snake_case cho `output_field`
- Validate `source_field` / `mapping_field`
- E2E test với Google Drive thật
