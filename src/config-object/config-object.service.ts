import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import * as fs from 'fs/promises';
import * as path from 'path';
import { getDriveFolderId, getGoogleDriveClient } from '../config/google-drive.config';
import { buildConfigObject } from './builders/config-object.builder';
import { loadClientConfigWorkbook } from './loaders/config-workbook.loader';
import { parseSheetToSnakeCaseRows } from './parsers/config-object-sheet.parser';
import { ConfigObjectBuildResult } from './types/config-object.types';
import { deriveClientSlug, resolveConfigCode } from './utils/config-code.utils';
import { findSheetName } from './utils/config-object.utils';

/**
 * Orchestration service for building the config object execution plan.
 *
 * Flow: Load from Drive → Parse Overview sheet → Build plan → Write JSON.
 *
 * @see loadClientConfigWorkbook
 * @see buildConfigObject
 */
@Injectable()
export class ConfigObjectService {
  private readonly drive: drive_v3.Drive;
  private readonly folderId: string;

  constructor() {
    this.drive = getGoogleDriveClient();
    this.folderId = getDriveFolderId();
  }

  /**
   * Creates `{clientSlug}_config_object.json` from the Overview sheet on Drive.
   *
   * @param configCodeOrClientName - Full config code (`mithacare_config`) or client slug (`danone`)
   * @returns File metadata and config object payload
   * @throws {HttpException} NOT_FOUND when file or sheet is missing
   * @throws {HttpException} INTERNAL_SERVER_ERROR on Drive API errors
   */
  async buildConfigObject(configCodeOrClientName: string): Promise<ConfigObjectBuildResult> {
    const configCode = resolveConfigCode(configCodeOrClientName);
    const clientSlug = deriveClientSlug(configCode);

    try {
      const { workbook, configFileName } = await loadClientConfigWorkbook(
        this.drive,
        this.folderId,
        configCode,
      );

      const overviewSheetName = findSheetName(workbook.SheetNames, 'Overview');
      if (!overviewSheetName) {
        throw new HttpException('Overview sheet not found', HttpStatus.NOT_FOUND);
      }

      const normalizedRows = parseSheetToSnakeCaseRows(workbook.Sheets[overviewSheetName]);
      const payload = buildConfigObject(
        workbook,
        configFileName,
        overviewSheetName,
        normalizedRows,
      );

      const exportsDir = path.join(process.cwd(), 'exports');
      await fs.mkdir(exportsDir, { recursive: true });

      const fileName = `${clientSlug}_config_object.json`;
      const filePath = path.join(exportsDir, fileName);
      await fs.writeFile(filePath, JSON.stringify(payload, null, 2), 'utf-8');

      return {
        file_name: fileName,
        file_path: filePath,
        payload,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(`Drive API error: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
