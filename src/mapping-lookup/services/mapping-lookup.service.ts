import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import { getDriveFolderId, getGoogleDriveClient } from '../../config/google-drive.config';
import { Readable } from 'stream';
import * as XLSX from 'xlsx';
import * as fs from 'fs/promises';
import * as path from 'path';
import { buildMappingLookups } from '../builders/mapping-lookup.builder';
import { MappingLookupResult, RawSheetRows } from '../types/mapping-lookup.types';

/**
 * Service tải 3 sheet mapping lookup từ Google Drive.
 * Service for loading mapping lookup sheets from Google Drive.
 *
 * Extract: `Model_Mapping`, `Shop_Mapping`, `Label_Config`.
 * Output index `mappingLookups` keyed by ID cho resolve G2/G3.
 * Outputs ID-keyed `mappingLookups` index for G2/G3 resolve.
 *
 * Ghi kết quả ra `exports/{clientName}_mapping_lookup.json`.
 *
 * @see getGoogleDriveClient
 * @see getDriveFolderId
 */
@Injectable()
export class MappingLookupService {
  private drive: drive_v3.Drive;
  private folderId: string;

  constructor() {
    this.drive = getGoogleDriveClient();
    this.folderId = getDriveFolderId();
  }

  /**
   * Tải file `{clientName}_config` từ Drive, build index lookup, ghi JSON.
   * Downloads `{clientName}_config` from Drive, builds lookup index, writes JSON.
   *
   * @param clientName - Tên client (không kèm `_config`) / Client name without suffix
   * @returns Mapping lookup index với `mappingLookups` / ID-keyed mapping lookup result
   * @throws {HttpException} NOT_FOUND khi không tìm thấy file / When config file is missing
   * @throws {HttpException} INTERNAL_SERVER_ERROR khi lỗi Drive API / On Drive API errors
   */
  async getMappingLookup(clientName: string): Promise<MappingLookupResult> {
    const targetFileName = `${clientName}_config`;

    const query = `name = '${targetFileName}' and '${this.folderId}' in parents and trashed = false`;

    try {
      const searchRes = await this.drive.files.list({
        q: query,
        fields: 'files(id, name, mimeType)',
      });

      const files = searchRes.data.files;
      if (!files || files.length === 0) {
        throw new HttpException(`Không tìm thấy file cho client: ${clientName}`, HttpStatus.NOT_FOUND);
      }

      const fileId = files[0].id;
      const mimeType = files[0].mimeType;

      let fileRes;
      if (mimeType === 'application/vnd.google-apps.spreadsheet') {
        fileRes = await this.drive.files.export(
          { fileId: fileId, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
          { responseType: 'stream' },
        );
      } else {
        fileRes = await this.drive.files.get(
          { fileId: fileId, alt: 'media' },
          { responseType: 'stream' },
        );
      }

      const buffer = await this.readStreamToBuffer(fileRes.data as Readable);
      const workbook = XLSX.read(buffer, { type: 'buffer' });

      console.log('Sheet names in workbook:', workbook.SheetNames);

      const sheetsToExtract = ['Model_Mapping', 'Shop_Mapping', 'Label_Config'];
      const rawSheets: RawSheetRows = {};

      sheetsToExtract.forEach((targetSheetName) => {
        const actualSheetName = workbook.SheetNames.find(
          (name) => name.toLowerCase() === targetSheetName.toLowerCase(),
        );

        if (actualSheetName) {
          const sheet = workbook.Sheets[actualSheetName];
          if (sheet) {
            const data = XLSX.utils.sheet_to_json(sheet, {
              range: 2,
              header: 0,
            });

            console.log(`Sheet "${actualSheetName}" has ${data.length} rows`);
            rawSheets[actualSheetName] = data;
          }
        } else {
          console.warn(`Sheet "${targetSheetName}" not found. Available sheets:`, workbook.SheetNames);
        }
      });

      const lookupResult: MappingLookupResult = {
        config_name: files[0].name,
        mappingLookups: buildMappingLookups(rawSheets),
        availableSheets: workbook.SheetNames,
      };

      const exportsDir = path.join(process.cwd(), 'exports');
      await fs.mkdir(exportsDir, { recursive: true });

      const filePath = path.join(exportsDir, `${clientName}_mapping_lookup.json`);
      await fs.writeFile(filePath, JSON.stringify(lookupResult, null, 2), 'utf-8');
      console.log(`File saved: ${filePath}`);

      return lookupResult;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(`Lỗi Drive API: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Gom stream Drive response thành Buffer.
   * Aggregates a Drive response stream into a Buffer.
   *
   * @param stream - Readable stream từ Drive / Drive response stream
   * @returns Buffer đầy đủ / Complete buffer
   */
  private readStreamToBuffer(stream: Readable): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }
}
