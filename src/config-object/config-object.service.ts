import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import * as fs from 'fs/promises';
import * as path from 'path';
import { getDriveFolderId, getGoogleDriveClient } from '../config/google-drive.config';
import { buildConfigObject } from './builders/config-object.builder';
import { loadClientConfigWorkbook } from './loaders/config-workbook.loader';
import { parseSheetToSnakeCaseRows } from './parsers/config-object-sheet.parser';
import { ConfigObjectBuildResult } from './types/config-object.types';
import { findSheetName } from './utils/config-object.utils';

/**
 * Service orchestration build config object (execution plan).
 * Orchestration service for building the config object execution plan.
 *
 * Luồng: Load Drive → Parse sheet Overview → Build plan → Ghi JSON.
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
   * Tạo file `{clientName}_config_object.json` từ sheet Overview trên Drive.
   * Creates `{clientName}_config_object.json` from the Overview sheet on Drive.
   *
   * @param clientName - Tên client (không kèm suffix) / Client name without suffix
   * @returns Metadata file và execution plan / File metadata and config object payload
   * @throws {HttpException} NOT_FOUND khi thiếu file hoặc sheet Overview / When file or sheet is missing
   * @throws {HttpException} INTERNAL_SERVER_ERROR khi lỗi Drive API / On Drive API errors
   */
  async buildConfigObject(clientName: string): Promise<ConfigObjectBuildResult> {
    try {
      const { workbook, configFileName } = await loadClientConfigWorkbook(
        this.drive,
        this.folderId,
        clientName,
      );

      const overviewSheetName = findSheetName(workbook.SheetNames, 'Overview');
      if (!overviewSheetName) {
        throw new HttpException('Không tìm thấy sheet Overview', HttpStatus.NOT_FOUND);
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

      const fileName = `${clientName}_config_object.json`;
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

      throw new HttpException(`Lỗi Drive API: ${error.message}`, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
