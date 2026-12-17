import { createHash, timingSafeEqual } from 'node:crypto';
import { Controller, Get, Headers, NotFoundException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../common/auth/decorators';
import { env } from '../config/env';
import { ServerlessService } from './serverless.service';

const digest = (s: string) => createHash('sha256').update(s).digest();

/** Called once a day by Vercel, which sends CRON_SECRET. Hidden (404) everywhere else. */
@ApiExcludeController()
@Controller('cron')
export class CronController {
  constructor(private readonly serverless: ServerlessService) {}

  @Public()
  @Get('daily')
  async daily(@Headers('authorization') authorization?: string): Promise<{ status: 'ok' }> {
    const secret = env().CRON_SECRET;
    if (!secret || !timingSafeEqual(digest(authorization ?? ''), digest(`Bearer ${secret}`))) throw new NotFoundException();
    await this.serverless.daily();
    return { status: 'ok' };
  }
}
