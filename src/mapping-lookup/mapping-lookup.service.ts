import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import { getDriveFolderId, getGoogleDriveClient } from '../config/google-drive.config';
import { Readable } from 'stream';
import * as XLSX from 'xlsx';
import * as fs from 'fs/promises';
import * as path from 'path';
import { deriveClientSlug, resolveConfigCode } from '../config-object/utils/config-code.utils';
import { buildMappingLookups } from './builders/mapping-lookup.builder';
import { MappingLookupResult, RawSheetRows } from './types/mapping-lookup.types';

/**
 * Service for loading mapping lookup sheets from Google Drive.
 *
 * Extract: `Model_Mapping`, `Shop_Mapping`, `Label_Config`.
 * Outputs ID-keyed `mappingLookups` index for G2/G3 resolve.
 *
 * Writes result to `exports/{clientName}_mapping_lookup.json`.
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
   * Downloads config from Drive, builds lookup index, writes JSON.
   *
   * @param configCodeOrClientName - Full config code (`mithacare_config`) or client slug (`danone`)
   * @returns ID-keyed mapping lookup result with `mappingLookups`
   * @throws {HttpException} NOT_FOUND when config file is missing
   * @throws {HttpException} INTERNAL_SERVER_ERROR on Drive API errors
   */
  async getMappingLookup(configCodeOrClientName: string): Promise<MappingLookupResult> {
    const configCode = resolveConfigCode(configCodeOrClientName);
    const clientSlug = deriveClientSlug(configCode);
    const targetFileName = configCode;

    const query = `name = '${targetFileName}' and '${this.folderId}' in parents and trashed = false`;

    try {
      const searchRes = await this.drive.files.list({
        q: query,
        fields: 'files(id, name, mimeType)',
      });

      const files = searchRes.data.files;
      if (!files || files.length === 0) {
        throw new HttpException(`File not found for config: ${configCode}`, HttpStatus.NOT_FOUND);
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

      const filePath = path.join(exportsDir, `${clientSlug}_mapping_lookup.json`);
      await fs.writeFile(filePath, JSON.stringify(lookupResult, null, 2), 'utf-8');
      console.log(`File saved: ${filePath}`);

      return lookupResult;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(`Drive API error: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * Aggregates a Drive response stream into a Buffer.
   *
   * @param stream - Drive response stream
   * @returns Complete buffer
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