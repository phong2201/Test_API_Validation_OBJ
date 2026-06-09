---
name: Split Config Validation API
overview: "Align với ECA Export Template API: `GET eca/export-template/validate-config?config=` (JSON message/error_messages) và `POST eca/export-template/export` (job_id). Giữ `/api/config-object` và `/api/mapping-lookup` cho build artifacts; validation expose qua module `export-template` thay `/api/config-validation`."
todos:
  - id: revert-config-object
    content: "Revert ConfigObjectController/Service/Module: build-only, remove MappingLookup dependency and buildAndValidateConfigObject()"
    status: completed
  - id: export-config-service
    content: Export ConfigObjectService from ConfigObjectModule so the validation module can inject it
    status: completed
  - id: create-validation-module
    content: "Create config-validation module: service (build + validate), controller GET /api/config-validation, wire into AppModule"
    status: completed
  - id: align-eca-routes
    content: "Tạo export-template module với GET validate-config theo contract ECA"
    status: completed
  - id: implement-export-job
    content: "POST eca/export-template/export + JobService trả job_id"
    status: completed
  - id: finish-validator-tests
    content: Complete validator spec + add smoke test for export-template validate/export
    status: in_progress
isProject: false
---

# Split Config Object and Config Validation into Separate APIs

## Context

The previous plan ([`.cursor/plans/config_object_validation_2cf206a5.plan.md`](.cursor/plans/config_object_validation_2cf206a5.plan.md)) **merged** validation + mapping lookup into `GET /api/config-object` via `buildAndValidateConfigObject()`. Current code:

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

**Current goal:** ECA Export Template APIs + dev build endpoints.

## ECA Export Template API Overview

### 1. Validate Config

| | |
|---|---|
| **Endpoint** | `GET eca/export-template/validate-config?config=<config_code>` |
| **Method** | GET |
| **Usage** | Kiểm tra một template cụ thể có hợp lệ hay không |
| **Param** | `config` — tên file config trên Drive (vd. `mithacare_config`) |

**Success (200):** `{ "message": "Configuration is valid!" }`

**Failed (422):** `{ "error_messages": ["Source Field of Category is required"] }`

### 2. Export Template Config

| | |
|---|---|
| **Endpoint** | `POST eca/export-template/export` |
| **Method** | POST |
| **Usage** | Gửi yêu cầu xuất data theo template config |

**Request body:**
```json
{
  "config_code": "mithacare_config",
  "filters": ["labels:9272 AND labels:10981 AND industry_id:(2 31 65)", "-abnormal:1"],
  "emails": ["tanvd@younetgroup.com"],
  "collection": ["product_item_weekly"],
  "shards": ["202601"]
}
```

**Response (200):** `{ "job_id": 17517 }`

```mermaid
flowchart LR
  subgraph eca [ECA APIs]
    VC["GET eca/export-template/validate-config"]
    EX["POST eca/export-template/export"]
  end
  subgraph dev [Dev build APIs]
    CO["GET /api/config-object"]
    ML["GET /api/mapping-lookup"]
  end

  VC --> ValidateOnly["buildConfigObject → validate → ECA JSON"]
  EX --> ExportJob["validate → build → mapping lookup → job_id"]
  CO --> BuildOnly["buildConfigObject → download JSON"]
  ML --> LookupOnly["getMappingLookup → download JSON"]
```

| API | Route | Behavior | Response |
|-----|-------|----------|----------|
| Validate Config | `GET eca/export-template/validate-config?config=...` | Build → validate output fields | ECA JSON (422 `error_messages`, 200 `message`) |
| Export Template | `POST eca/export-template/export` | Validate → build artifacts → submit job | `{ job_id }` |
| Config Object (dev) | `GET /api/config-object?client_name=...` | Build from Drive → write `exports/{client}_config_object.json` | HTTP 200 + file download |
| Mapping Lookup (dev) | `GET /api/mapping-lookup?client_name=...` | Build mapping index | HTTP 200 + file download |

## Already Done (Keep As-Is)

Pure validator implemented at [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts):
- `flattenOutputColumns()`, `isEmptyValue()`, `validateConfigObject()`
- Unit tests at [`src/config-object/validators/config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts)

Types at [`src/config-object/types/validation.types.ts`](src/config-object/types/validation.types.ts) — use `ConfigValidationResponse` for the new API response.

## Changes Required

### 1. Revert `/api/config-object` to Build-Only

**[`src/config-object/config-object.controller.ts`](src/config-object/config-object.controller.ts)**
- Call `buildConfigObject()` again instead of `buildAndValidateConfigObject()`
- Update JSDoc: endpoint only builds + downloads, does not validate

**[`src/config-object/config-object.service.ts`](src/config-object/config-object.service.ts)**
- Remove method `buildAndValidateConfigObject()`
- Remove inject `MappingLookupService` and related imports
- Remove import `validateConfigObject` (validation moves to new module)

**[`src/config-object/config-object.module.ts`](src/config-object/config-object.module.ts)**
- Remove `imports: [MappingLookupModule]` — config-object no longer depends on mapping-lookup

### 2. Create Separate Config Validation Module

New structure:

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

- Inject `ConfigObjectService` (reuse build pipeline, do not duplicate Drive/parse logic)
- Import `validateConfigObject` from [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts)

**[`src/config-validation/config-validation.controller.ts`](src/config-validation/config-validation.controller.ts)**

- Route: `@Controller('api/config-validation')`
- `GET ?client_name=...` → call service → return JSON (not `res.download`)
- `BadRequestException` when `client_name` is missing (same pattern as other controllers)

**[`src/config-validation/config-validation.module.ts`](src/config-validation/config-validation.module.ts)**

- `imports: [ConfigObjectModule]` — need to export `ConfigObjectService` from config-object module
- `controllers: [ConfigValidationController]`
- `providers: [ConfigValidationService]`

**[`src/config-object/config-object.module.ts`](src/config-object/config-object.module.ts)** — add `exports: [ConfigObjectService]`

**[`src/app.module.ts`](src/app.module.ts)** — import `ConfigValidationModule`

### 3. Sample Config Validation Response

**Error (422):**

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

**Valid (200):**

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

Validation rules **unchanged** (output fields only, not source) — see previous plan section "Validation rules".

### 4. Tests

- **Keep** [`config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts) — mark todo `add-tests` as completed
- **Add** smoke test for `ConfigValidationService` / `ConfigValidationController` (mock `ConfigObjectService`, assert 422 vs 200 response shape)
- No e2e Drive test in this scope

## Recommended Client Flow (ECA)

```mermaid
sequenceDiagram
  participant Client
  participant Validate as GET_validate-config
  participant Export as POST_export

  Client->>Validate: config=mithacare_config
  alt invalid
    Validate-->>Client: 422 error_messages
  else valid
    Validate-->>Client: 200 message
    Client->>Export: config_code + filters + emails + collection + shards
    Export-->>Client: job_id
  end
```

Export flow builds config object + mapping lookup internally before returning `job_id`.

## Out of Scope

- Job Tracker / async `jobId` in `ConfigValidationResponse`
- Warning snake_case for `output_field`
- Validate `source_field` / `mapping_field`
- E2E test with real Google Drive
