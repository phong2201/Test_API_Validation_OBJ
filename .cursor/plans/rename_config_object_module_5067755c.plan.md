---
name: Rename Config Object Module
overview: Đổi tên `overview-direct` → `config-object` (execution plan) và `drive` → `mapping-lookup` (3 sheet Model/Shop/Label lookup), làm rõ pipeline resolve G1/G2/G3, xóa dead code `src/services/` và `test/`.
todos:
  - id: rename-mapping-lookup
    content: "Rename drive -> mapping-lookup: folder, classes, API, output file, specs"
    status: pending
  - id: rename-config-object
    content: Rename overview-direct -> config-object (files, classes, types, imports)
    status: pending
  - id: update-apis-output
    content: Doi API mapping-lookup + config-object va ten file JSON export
    status: pending
  - id: update-jsdoc
    content: "Cap nhat JSDoc: execution plan vs mapping lookup, G1/G2/G3 resolve context"
    status: pending
  - id: remove-dead-code
    content: Xoa src/services/, src/types/config.types.ts, test/; cap nhat package.json
    status: pending
  - id: verify-build
    content: yarn build + verify 2 endpoint mapping-lookup va config-object
    status: pending
isProject: false
---

# Kế hoạch: Mapping Lookup + Config Object — hai module có tên rõ nghĩa

## Kiến trúc tổng thể

Hai module **độc lập**, hai artifact JSON, cùng nguồn file `{client}_config` trên Google Drive:

```mermaid
flowchart TB
  subgraph mappingMod [src/mapping-lookup]
    mapApi["GET /api/mapping-lookup?client_name="]
    mapSvc[MappingLookupService]
    mappingJson["exports/client_mapping_lookup.json"]
  end
  subgraph configObj [src/config-object]
    configApi["GET /api/config-object?client_name="]
    configSvc[ConfigObjectService]
    planJson["exports/client_config_object.json"]
  end
  subgraph shared [Shared infra]
    gdrive[google-drive.config.ts]
  end
  subgraph runtime [Runtime export - phase sau]
    solr[Solr batch data]
    resolver[Field resolver G1 G2 G3 G4]
    output[Resolved export rows]
  end
  gdrive --> mapSvc
  gdrive --> configSvc
  mapApi --> mapSvc --> mappingJson
  configApi --> configSvc --> planJson
  solr --> resolver
  planJson --> resolver
  mappingJson --> resolver
  resolver --> output
```

| Module | Vai trò | Output JSON |
|---|---|---|
| `src/mapping-lookup/` (rename từ `drive/`) | Tải 3 sheet lookup: `Model_Mapping`, `Shop_Mapping`, `Label_Config` | `{client}_mapping_lookup.json` |
| `src/config-object/` (rename từ `overview-direct/`) | Build **execution plan** từ sheet Overview | `{client}_config_object.json` |

Auth Drive dùng chung qua [`src/config/google-drive.config.ts`](src/config/google-drive.config.ts) — **không đổi**.

**Task này: rename + dọn dead code.** Runtime resolver Solr (bước 5.x, 7) — **phase sau**.

---

## Luồng resolve runtime (reference)

### G2 — Mapping columns

```
Solr: { "model_id": 123 }
Lookup từ mapping-lookup JSON → { "category": "...", "stage_macro": "IFFO" }
```

### G3 — Label columns

```
Solr: { "labels": [8372, 9135] }
Lookup Label_Config → { "organic_unit_volume": 59 }
```

### G1 — Direct columns

| Plan field | Resolve |
|---|---|
| Không `transform`/`mapping_table` | Map thẳng `source_field` từ Solr |
| Có `transform: format_month` | `shard: 202605` → `"2026-05"` |
| Có `mapping_table` + `mapping_field` | Tra lookup/DB theo ID |

---

## Phạm vi rename

### 1. Rename `src/drive/` → `src/mapping-lookup/`

| Cũ | Mới |
|---|---|
| `src/drive/` | `src/mapping-lookup/` |
| `DriveModule` | `MappingLookupModule` |
| `DriveService` | `MappingLookupService` |
| `DriveController` | `MappingLookupController` |
| `getClientConfig()` | `getMappingLookup()` |
| Route `GET /api/config` | `GET /api/mapping-lookup` |
| File `{client}_config.json` | `{client}_mapping_lookup.json` |
| `drive.service.spec.ts` | `mapping-lookup.service.spec.ts` |
| `drive.controller.spec.ts` | `mapping-lookup.controller.spec.ts` |

Cấu trúc module (flat, giống pattern NestJS chuẩn):

```
src/mapping-lookup/
  mapping-lookup.module.ts
  mapping-lookup.controller.ts    # HTTP only
  mapping-lookup.service.ts       # Drive → parse 3 sheets → write JSON
  mapping-lookup.service.spec.ts
  mapping-lookup.controller.spec.ts
```

Logic giữ nguyên: extract `Model_Mapping`, `Shop_Mapping`, `Label_Config`, structure `output_columns`.

Cập nhật [`src/app.module.ts`](src/app.module.ts): `MappingLookupModule` thay `DriveModule`.

### 2. Rename `src/overview-direct/` → `src/config-object/`

| Cũ | Mới |
|---|---|
| `src/overview-direct/` | `src/config-object/` |
| `OverviewDirectModule/Service/Controller` | `ConfigObjectModule/Service/Controller` |
| `createOverviewDirectGroup()` | `buildConfigObject()` |
| `OverviewDirectExport` | `ConfigObject` |
| `buildOverviewDirectExport()` | `buildConfigObject()` (builder) |
| Route `/api/overview/direct` | `/api/config-object` |
| File `_overview_direct.json` | `_config_object.json` |
| `overview-*.ts` (utils, loader, parser...) | `config-*.ts` / `config-object-*.ts` |

```
src/config-object/
  config-object.module.ts
  config-object.controller.ts
  config-object.service.ts
  types/ utils/ loaders/ parsers/ grouping/
  field-reference/ resolvers/ mappers/ builders/
```

### 3. JSDoc song ngữ

- **mapping-lookup**: vai trò provider lookup G2/G3, cấu trúc `output_columns`
- **config-object**: execution plan, liên kết tới mapping lookup qua `mapping_sheet`/`mapping_field`
- Ghi rõ runtime resolve G1/G2/G3/G4 là phase sau

### 4. Xóa dead code

| Xóa | Lý do |
|---|---|
| `src/services/` (5 files) | Không wired, toàn stub |
| `src/types/config.types.ts` | Chỉ dùng bởi services |
| `test/` | E2e placeholder |

Cập nhật [`package.json`](package.json): bỏ `test:e2e`, sửa glob `format`/`lint`.

### 5. Verify

```bash
yarn build
curl "http://localhost:3000/api/mapping-lookup?client_name=danone"
curl "http://localhost:3000/api/config-object?client_name=danone"
```

---

## Breaking changes (cố ý)

| Cũ | Mới |
|---|---|
| `GET /api/config` | `GET /api/mapping-lookup` |
| `GET /api/overview/direct` | `GET /api/config-object` |
| `{client}_config.json` | `{client}_mapping_lookup.json` |
| `{client}_overview_direct.json` | `{client}_config_object.json` |

Payload JSON **giữ nguyên cấu trúc** bên trong (chỉ đổi tên file export và route).

---

## Phase sau (ngoài scope)

- Module `field-resolver`: Solr batch + ConfigObject + mapping lookup → resolved rows
- Inject `MappingLookupService.getMappingLookup()` thay vì đọc file exports

## Tiêu chí hoàn thành

- Hai module tên rõ nghĩa: `mapping-lookup` + `config-object`
- Service/controller tách riêng từng module
- JSDoc mô tả pipeline G1/G2/G3
- `src/services/`, `test/` đã xóa
- `yarn build` pass
