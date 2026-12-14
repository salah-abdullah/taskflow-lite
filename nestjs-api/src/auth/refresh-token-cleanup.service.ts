import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Deletes refresh tokens whose expiry has passed (used, revoked or not). Revoked tokens that
 * have not expired yet are kept on purpose: replaying one is how token theft is detected.
 * Idempotent, so several instances running it at once is harmless.
 */
@Injectable()
export class RefreshTokenCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RefreshTokenCleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
  ) {}

  onModuleInit() {
    void this.purgeExpired();
    this.timer = setInterval(() => void this.purgeExpired(), CLEANUP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async purgeExpired(): Promise<number> {
    try {
      const result = await this.refreshRepo.delete({ expiresAt: LessThan(new Date()) });
      const count = result.affected ?? 0;
      if (count > 0) this.logger.log(`Deleted ${count} expired refresh token(s)`);
      return count;
    } catch (err) {
      this.logger.error('Refresh token cleanup failed', err instanceof Error ? err.stack : err);
      return 0;
    }
  }
}
