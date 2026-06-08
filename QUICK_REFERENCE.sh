#!/bin/bash

# Quick Reference: Config Validation System
# Run these commands to test the implementation

echo "=== Config Parsing & Validation API Reference ==="
echo ""

# 1. Validate config and get job status
echo "1. Validate Config (Main Workflow)"
echo "   GET /api/config/validate?config_code=mithacare&client_name=Danone"
echo ""
echo "   Example cURL:"
echo '   curl "http://localhost:3000/api/config/validate?config_code=mithacare&client_name=Danone"'
echo ""
echo "   Response:"
echo "   {
      \"success\": true,
      \"jobId\": \"job_1234567890_abc123\",
      \"config\": {
        \"config_name\": \"mithacare_config\",
        \"output_columns\": [...],
        \"mapping_sheets\": [...]
      },
      \"validation\": {
        \"valid\": true,
        \"errorCount\": 0,
        \"warningCount\": 1,
        \"errors\": [],
        \"warnings\": [...]
      }
    }"
echo ""

# 2. Get job status
echo "2. Get Job Status"
echo "   GET /api/config/job-status/:jobId"
echo ""
echo "   Example cURL:"
echo '   curl "http://localhost:3000/api/config/job-status/job_1234567890_abc123"'
echo ""

# 3. List all jobs
echo "3. List All Jobs"
echo "   GET /api/config/jobs"
echo ""
echo "   Example cURL:"
echo '   curl "http://localhost:3000/api/config/jobs"'
echo ""

# 4. Download config
echo "4. Download Config as JSON"
echo "   GET /api/config/download?client_name=Danone"
echo ""
echo "   Example cURL:"
echo '   curl "http://localhost:3000/api/config/download?client_name=Danone" -O'
echo ""

# 5. Run tests
echo "5. Run Validation Tests"
echo "   npm test -- src/services/config-validation.service.spec.ts"
echo ""

# 6. Run full test suite
echo "6. Run All Tests"
echo "   npm test"
echo ""

# 7. Start dev server
echo "7. Start Development Server"
echo "   npm run start:dev"
echo ""

# 8. Build for production
echo "8. Build for Production"
echo "   npm run build"
echo ""

echo "=== Validation Rules ==="
echo ""
echo "✅ CRITICAL (Block Export):"
echo "   - Config cannot be empty"
echo "   - Must have config_name"
echo "   - Must have at least 1 output_column"
echo "   - output_group must be: direct|mapping|label|computing"
echo "   - Direct group requires: source_field"
echo "   - Mapping group requires: source_field, mapping_sheet, mapping_field"
echo "   - Label group requires: source_field='labels', mapping_sheet, mapping_field"
echo "   - Computing group requires: is_group_by=false, (aggregate OR formula_params)"
echo "   - No duplicate order values"
echo "   - All referenced mapping sheets must exist"
echo ""

echo "🟡 WARNINGS (Non-blocking):"
echo "   - output_field should use snake_case"
echo "   - Orders should be sequential from 1"
echo "   - Mapping sheets list should be provided if referenced"
echo ""

echo "=== Config Object Structure ==="
echo ""
echo "Direct Column:"
echo '{
  \"order\": 1,
  \"output_name\": \"Field Name\",
  \"output_field\": \"field_name\",
  \"output_group\": \"direct\",
  \"source_field\": \"source_name\",
  \"is_group_by\": true,
  \"transform\": \"format_month\"  // Optional
}'
echo ""

echo "Mapping Column:"
echo '{
  \"order\": 2,
  \"output_name\": \"Category\",
  \"output_field\": \"category\",
  \"output_group\": \"mapping\",
  \"source_field\": \"model_id\",
  \"mapping_sheet\": \"model_mapping\",
  \"mapping_field\": \"category\",
  \"is_group_by\": true
}'
echo ""

echo "Label Column:"
echo '{
  \"order\": 3,
  \"output_name\": \"Volume\",
  \"output_field\": \"volume\",
  \"output_group\": \"label\",
  \"source_field\": \"labels\",  // Must be \"labels\"
  \"mapping_sheet\": \"label_config\",
  \"mapping_field\": \"base_size\",
  \"is_group_by\": true
}'
echo ""

echo "Computing Column (with Aggregate):"
echo '{
  \"order\": 4,
  \"output_name\": \"GMV\",
  \"output_field\": \"gmv\",
  \"output_group\": \"computing\",
  \"source_field\": \"gmv\",
  \"aggregate\": \"SUM\",  // SUM|AVG|MAX|MIN|COUNT
  \"is_group_by\": false
}'
echo ""

echo "Computing Column (with Formula):"
echo '{
  \"order\": 5,
  \"output_name\": \"Volume Sales\",
  \"output_field\": \"volume_sales\",
  \"output_group\": \"computing\",
  \"formula_params\": {
    \"fields\": [\"base_size\", \"pack_size\", \"sold\"],
    \"formula\": \"base_size x pack_size x sold\"
  },
  \"is_group_by\": false
}'
echo ""

echo "=== Key Files ==="
echo ""
echo "Core Services:"
echo "  ✓ src/types/config.types.ts"
echo "  ✓ src/services/config-validation.service.ts"
echo "  ✓ src/services/job-tracker.service.ts"
echo "  ✓ src/services/notification.service.ts"
echo ""

echo "Integration:"
echo "  ✓ src/drive/drive.service.ts"
echo "  ✓ src/drive/drive.controller.ts"
echo ""

echo "Documentation:"
echo "  ✓ CONFIG_VALIDATION_GUIDE.md (Complete guide with examples)"
echo "  ✓ IMPLEMENTATION_SUMMARY.md (Implementation details)"
echo ""

echo "=== Error Notification ==="
echo ""
echo "When validation fails:"
echo "  1. Job marked as 'failed'"
echo "  2. Errors stored in job tracker"
echo "  3. Email sent to client with:"
echo "     - Detailed error messages"
echo "     - Field locations (e.g., output_columns[2].mapping_sheet)"
echo "     - Job ID for tracking"
echo "     - Timestamp"
echo ""

echo "=== File Locations ==="
echo ""
echo "Config saved to: exports/{client_name}_config.json"
echo "All job data: tracked in memory (JobTrackerService)"
echo ""

echo "=== Integration with Export Phase ==="
echo ""
echo "After validation succeeds:"
echo "  const { config } = await driveService.loadAndValidateConfig()"
echo "  const exportJobId = await exportService.requestExport()"
echo ""
echo "See: src/services/export.service.ts"
echo ""
