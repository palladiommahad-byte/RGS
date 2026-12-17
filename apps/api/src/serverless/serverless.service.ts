import { Injectable, Logger } from '@nestjs/common';
import { StayCycleService } from '../billing/stay-cycle.service';
import { RecurringService } from '../expenses/recurring.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RetentionService } from '../retention/retention.service';

const CATCH_UP_MS = 5 * 60_000;

/**
 * Scheduled work on hosts that pause the API between requests (Vercel), where the @Cron
 * timers cannot run. Every job is idempotent and records events at the time they were due,
 * so running late changes nothing:
 * - the 5-minute jobs run before a request is answered, at most once per CATCH_UP_MS: whoever
 *   opens the app always sees up-to-date rooms and stays;
 * - the nightly jobs run from Vercel's daily cron (GET /api/v1/cron/daily).
 */
@Injectable()
export class ServerlessService {
  private readonly logger = new Logger(ServerlessService.name);
  private lastRun = 0;
  private running: Promise<void> | null = null;

  constructor(
    private readonly stayCycle: StayCycleService,
    private readonly notifications: NotificationsService,
    private readonly recurring: RecurringService,
    private readonly retention: RetentionService,
  ) {}

  /** Never throws: a failed job must not block the request that triggered it. */
  async catchUp(): Promise<void> {
    if (this.running) return this.running;
    if (Date.now() - this.lastRun < CATCH_UP_MS) return;
    this.lastRun = Date.now();
    this.running = this.frequent().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  async daily(): Promise<void> {
    await this.frequent();
    await this.step('recurring-expenses', () => this.recurring.nightly());
    await this.step('passport-retention', () => this.retention.nightly());
    await this.step('notification-retention', () => this.notifications.purgeOld());
  }

  private async frequent(): Promise<void> {
    await this.step('stay-cycle', () => this.stayCycle.run());
    await this.step('checkout-reminders', () => this.notifications.sendCheckoutReminders());
  }

  private async step(name: string, job: () => Promise<unknown>): Promise<void> {
    try {
      await job();
    } catch (e) {
      this.logger.error(`${name} failed: ${String(e)}`);
    }
  }
}
