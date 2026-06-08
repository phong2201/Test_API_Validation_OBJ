/**
 * Tải workbook config client từ Google Drive.
 * Loads a client config workbook from Google Drive.
 */

import { HttpException, HttpStatus } from '@nestjs/common';
import { drive_v3 } from 'googleapis';
import { Readable } from 'stream';
import * as XLSX from 'xlsx';
import { readStreamToBuffer } from '../utils/config-object.utils';

/**
 * Tìm và tải file `{clientName}_config` từ folder Drive.
 * Finds and downloads the `{clientName}_config` file from Drive.
 *
 * @param drive - Client Drive v3 đã xác thực / Authenticated Drive v3 client
 * @param folderId - ID folder chứa config / Drive folder ID
 * @param clientName - Tên client (không kèm `_config`) / Client name without suffix
 * @returns Workbook XLSX và tên file gốc / Parsed workbook and source file name
 * @throws {HttpException} NOT_FOUND khi không tìm thấy file / When config file is missing
 */
export async function loadClientConfigWorkbook(
  drive: drive_v3.Drive,
  folderId: string,
  clientName: string,
): Promise<{ workbook: XLSX.WorkBook; configFileName: string }> {
  const targetFileName = `${clientName}_config`;
  const query = `name = '${targetFileName}' and '${folderId}' in parents and trashed = false`;

  const searchRes = await drive.files.list({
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
