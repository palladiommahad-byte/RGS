import { Controller, Get, NotFoundException, Query, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../common/auth/decorators';
import { DatabaseStorageService } from './database-storage.service';
import { StorageService } from './storage.service';

/** Serves the short-lived signed links of files kept in the database (see DatabaseStorageService). */
@ApiExcludeController()
@Controller('files')
export class FilesController {
  constructor(private readonly storage: StorageService) {}

  @Public()
  @Get()
  async file(
    @Query('bucket') bucket: unknown,
    @Query('key') key: unknown,
    @Query('exp') exp: unknown,
    @Query('sig') sig: unknown,
    @Res() res: Response,
  ): Promise<void> {
    const valid = [bucket, key, exp, sig].every((v) => typeof v === 'string');
    const file =
      valid && this.storage instanceof DatabaseStorageService
        ? await this.storage.open(bucket as string, key as string, Number(exp), sig as string)
        : null;
    if (!file) throw new NotFoundException();
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.end(file.body);
  }
}
