/**
 * Loads a client config workbook from Google Drive.
 */

import { HttpException, HttpStatus } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import { Readable } from 'stream';
import * as XLSX from 'xlsx';
import { readStreamToBuffer } from '../utils/config-object.utils';

/**
 * Finds and downloads a config file from Drive by full config code.
 *
 * @param drive - Authenticated Drive v3 client
 * @param folderId - Drive folder ID
 * @param configCode - Full Drive filename (e.g. `mithacare_config`)
 * @returns Parsed workbook and source file name
 * @throws {HttpException} NOT_FOUND when config file is missing
 */
export async function loadClientConfigWorkbook(
  drive: drive_v3.Drive,
  folderId: string,
  configCode: string,
): Promise<{ workbook: XLSX.WorkBook; configFileName: string }> {
  const targetFileName = configCode;
  const query = `name = '${targetFileName}' and '${folderId}' in parents and trashed = false`;

  const searchRes = await drive.files.list({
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
    fileRes = await drive.files.export(
      {
        fileId,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
      { responseType: 'stream' },
    );
  } else {
    fileRes = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
  }

  const buffer = await readStreamToBuffer(fileRes.data as Readable);
  const workbook = XLSX.read(buffer, { type: 'buffer' });

  return { workbook, configFileName: files[0].name ?? targetFileName };
}
