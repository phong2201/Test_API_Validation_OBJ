---
name: ECA API Overview Align
overview: Cập nhật Overview trong 2 file plan với contract ECA Export Template, đồng thời chỉnh code NestJS để expose `GET eca/export-template/validate-config` và `POST eca/export-template/export` đúng format response/job_id — tái sử dụng validator và build pipeline hiện có.
todos:
  - id: update-plan-overviews
    content: Cập nhật Overview + section ECA API trong cả 2 file plan (.cursor/plans/*.plan.md)
    status: completed
  - id: config-code-loader
    content: Đổi loader/service dùng config_code (full Drive filename) thay client_name
    status: completed
  - id: export-template-module
    content: "Tạo export-template module: GET validate-config (ECA response format) + types/DTO"
    status: completed
  - id: export-post-job
    content: Implement POST export + JobService (in-memory job_id) + wire build/validate/mapping lookup
    status: completed
  - id: deprecate-old-validation
    content: Deprecate/xóa /api/config-validation, cập nhật app.module wiring
    status: completed
  - id: eca-api-tests
    content: Thêm unit/smoke tests cho validate-config adapter và POST export + job_id
    status: in_progress
isProject: false
---

# Cập nhật Overview ECA API và align implementation

## Mục tiêu

1. Bổ sung **Overview** (ECA Export Template APIs) vào cả hai plan files
2. Align code với contract ECA thay vì format `/api/*` hiện tại

## ECA API Overview (nội dung thêm vào plan)

### 1. Validate Config

| | |
|---|---|
| **Endpoint** | `GET eca/export-template/validate-config?config=<config_code>` |
| **Method** | GET |
| **Usage** | Kiểm tra một template cụ thể có hợp lệ hay không |
| **Param** | `config` — tên file config trên Drive (vd. `mithacare_config`) |

**Success (200):**
```json
{ "message": "Configuration is valid!" }
```

**Failed (422):**
```json
{
  "error_messages": [
    "Source Field of Category is required"
  ]
}
```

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
  "filters": [
    "labels:9272 AND labels:10981 AND industry_id:(2 31 65)",
    "-abnormal:1",
    "-gift:1",
    "-country_id:0"
  ],
  "emails": ["tanvd@younetgroup.com"],
  "collection": ["product_item_weekly"],
  "shards": ["202601"]
}
```

**Response (200):**
```json
{ "job_id": 17517 }
```

### Luồng client đề xuất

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

---

## Gap analysis: code hiện tại vs ECA

| Khía cạnh | Hiện tại | ECA contract |
|-----------|----------|--------------|
| Route validate | `GET /api/config-validation?client_name=` | `GET eca/export-template/validate-config?config=` |
| Param | `client_name` (vd. `danone` → file `danone_config`) | `config` = full `config_code` (vd. `mithacare_config`) |
| Response valid | `{ success, valid, validation, config }` | `{ message: "Configuration is valid!" }` |
| Response invalid | nested `validation.errors[]` | `{ error_messages: string[] }` |
| Export | `GET /api/config-object` + `GET /api/mapping-lookup` → file download | `POST eca/export-template/export` → `{ job_id }` |
| Job tracker | Không có (chỉ có `jobId?` trong types) | Bắt buộc `job_id` numeric |

**Code tái sử dụng (giữ nguyên logic):**
- [`src/config-object/validators/config-object.validator.ts`](src/config-object/validators/config-object.validator.ts) — `validateConfigObject()`
- [`src/config-object/config-object.service.ts`](src/config-object/config-object.service.ts) — `buildConfigObject()`
- [`src/mapping-lookup/mapping-lookup.service.ts`](src/mapping-lookup/mapping-lookup.service.ts) — build mapping lookup trước export

---

## Thay đổi implementation

### 1. Module mới: `export-template`

Tạo [`src/export-template/`](src/export-template/) làm **facade ECA**:

```
src/export-template/
  export-template.module.ts
  export-template.controller.ts      # @Controller('eca/export-template')
  export-template-validation.service.ts
  export-template-export.service.ts
  types/export-template.types.ts     # request/response interfaces
  dto/export-template-export.dto.ts  # class-validator cho POST body
```

Wire vào [`src/app.module.ts`](src/app.module.ts).

### 2. Đổi loader: hỗ trợ `config_code`

[`src/config-object/loaders/config-workbook.loader.ts`](src/config-object/loaders/config-workbook.loader.ts) hiện build tên file từ `clientName`:

```25:26:src/config-object/loaders/config-workbook.loader.ts
  const targetFileName = `${clientName}_config`;
```

**Thay đổi:** thêm overload/param `configCode` — dùng trực tiếp làm tên file Drive (vd. `mithacare_config`). Cập nhật `ConfigObjectService.buildConfigObject()` nhận `configCode` thay vì `clientName`, derive `clientSlug` từ `config_code` (bỏ suffix `_config`) cho tên file export.

### 3. `GET validate-config`

**Controller** ([`export-template.controller.ts`](src/export-template/export-template.controller.ts)):
- `@Get('validate-config')` + `@Query('config')`
- `BadRequestException` nếu thiếu `config`

**Service** — wrap logic từ [`config-validation.service.ts`](src/config-validation/config-validation.service.ts):

```typescript
// Success
return { message: 'Configuration is valid!' };

// Failure (422)
throw new HttpException(
  { error_messages: validation.errors.map((e) => e.message) },
  HttpStatus.UNPROCESSABLE_ENTITY,
);
```

Không trả nested `validation` object ra ngoài — chỉ map `errors[].message` → `error_messages`.

### 4. `POST export`

**DTO** validate body fields:
- `config_code` (required string)
- `filters` (required string[])
- `emails` (required string[])
- `collection` (required string[])
- `shards` (required string[])

**Service flow:**
1. Gọi validate (reuse validation service — fail fast 422 nếu config invalid)
2. `buildConfigObject(configCode)` + `getMappingLookup(clientSlug)` — chuẩn bị artifacts trong `exports/`
3. Tạo job record → trả `{ job_id }`

**JobService** (mới, minimal):

```typescript
// src/export-template/job.service.ts
createJob(payload: ExportJobPayload): { job_id: number }
```

- In-memory counter bắt đầu từ env `JOB_ID_START` (default `1`) hoặc timestamp-based
- Lưu metadata job (config_code, filters, emails, collection, shards, createdAt) trong memory `Map` — đủ cho driver phase 1
- Interface sẵn để sau này proxy sang ECA backend qua `ECA_BASE_URL` (out of scope phase 1)

**Lưu ý:** Solr query execution + email delivery **không có trong repo** — endpoint chỉ submit job và trả `job_id`; worker thật là phase sau.

### 5. Xử lý routes cũ

| Route cũ | Hành động |
|----------|-----------|
| `GET /api/config-validation` | Deprecate — redirect logic sang export-template module; có thể giữ thin wrapper gọi cùng service hoặc xóa |
| `GET /api/config-object` | Giữ cho dev/debug download file (không nằm trong ECA contract) |
| `GET /api/mapping-lookup` | Giữ — được gọi nội bộ từ export flow |

Khuyến nghị: **giữ** `/api/config-object` và `/api/mapping-lookup` cho build artifacts; **thay thế** `/api/config-validation` bằng ECA route.

### 6. Cập nhật 2 file plan

#### [`split_config_validation_api_9589650b.plan.md`](.cursor/plans/split_config_validation_api_9589650b.plan.md)

- **overview** (YAML): mô tả align ECA `validate-config` + mapping với module `export-template`
- Thêm section **"ECA Export Template API Overview"** (nội dung ở trên)
- Cập nhật bảng API + sequence diagram theo route ECA
- Thêm todo mới: `align-eca-routes`, `implement-export-job`
- Đánh dấu `finish-validator-tests` vẫn in_progress

#### [`config_object_validation_2cf206a5.plan.md`](.cursor/plans/config_object_validation_2cf206a5.plan.md)

- **overview** (YAML): ghi chú plan gốc đã superseded; validation giờ expose qua ECA `validate-config`
- Thêm section **"ECA Context"** — validator thuần vẫn dùng nội bộ, response format do export-template adapter quyết định
- Ghi chú `buildAndValidateConfigObject()` đã revert theo split plan

### 7. Tests

- Unit test adapter: `validation.errors` → `error_messages`, success → `{ message }`
- Unit test `JobService.createJob()` trả numeric `job_id`
- Controller smoke test: `validate-config` 200/422, `export` 200 với valid body
- Giữ [`config-object.validator.spec.ts`](src/config-object/validators/config-object.validator.spec.ts) — không đổi rules

---

## Files chính bị ảnh hưởng

| File | Thay đổi |
|------|----------|
| [`.cursor/plans/split_config_validation_api_9589650b.plan.md`](.cursor/plans/split_config_validation_api_9589650b.plan.md) | Overview + ECA section |
| [`.cursor/plans/config_object_validation_2cf206a5.plan.md`](.cursor/plans/config_object_validation_2cf206a5.plan.md) | Overview + ECA context |
| `src/export-template/*` | Module/controller/services mới |
| [`src/config-object/loaders/config-workbook.loader.ts`](src/config-object/loaders/config-workbook.loader.ts) | `configCode` param |
| [`src/config-object/config-object.service.ts`](src/config-object/config-object.service.ts) | `configCode` thay `clientName` |
| [`src/config-validation/*`](src/config-validation/) | Deprecate/remove hoặc delegate |
| [`src/app.module.ts`](src/app.module.ts) | Import `ExportTemplateModule` |
