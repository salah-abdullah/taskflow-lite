import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { DataSource, EntityManager, IsNull, LessThan, Repository } from 'typeorm';
import { accessTokenTtlSeconds, getJwtSecret, refreshTokenTtlMs } from '../config/security.config';
import { User, UserRole } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshToken } from './entities/refresh-token.entity';

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** Access-token lifetime in seconds. */
  expiresIn: number;
}

const BCRYPT_COST = 10;
// Compared against when the email is unknown so that response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equalizer', BCRYPT_COST);

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const saved = await this.userRepo.save(
      this.userRepo.create({
        name: dto.name,
        email: normalizedEmail,
        passwordHash,
        role: UserRole.USER,
      }),
    );
    return { id: saved.id, name: saved.name, email: saved.email, role: saved.role };
  }

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    const passwordOk = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid credentials');
    }
    await this.refreshRepo.delete({ userId: user.id, expiresAt: LessThan(new Date()) });
    return this.issueTokens(user, this.refreshRepo.manager);
  }

  /**
   * Rotates the refresh token: the presented one is revoked and a new pair is issued.
   * Presenting an already-revoked token means it was stolen or replayed, so every
   * active session of that user is revoked.
   */
  async refresh(rawToken: string): Promise<AuthTokenResponse> {
    const result = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RefreshToken);
      const stored = await repo.findOne({
        where: { tokenHash: sha256(rawToken) },
        lock: { mode: 'pessimistic_write' },
      });
      if (!stored) return null;

      const now = new Date();
      if (stored.revokedAt) {
        await repo.update({ userId: stored.userId, revokedAt: IsNull() }, { revokedAt: now });
        return null;
      }
      if (stored.expiresAt <= now) return null;

      const user = await manager.findOne(User, { where: { id: stored.userId } });
      if (!user) return null;

      stored.revokedAt = now;
      await repo.save(stored);
      return this.issueTokens(user, manager);
    });

    if (!result) throw new UnauthorizedException('The refresh token is invalid or expired');
    return result;
  }

  /** Idempotent: unknown or already-revoked tokens are ignored. */
  async logout(rawToken: string): Promise<void> {
    await this.refreshRepo.update(
      { tokenHash: sha256(rawToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  private async issueTokens(user: User, manager: EntityManager): Promise<AuthTokenResponse> {
    const expiresIn = accessTokenTtlSeconds();
    const accessToken = await this.jwtService.signAsync(
      { email: user.email, role: user.role },
      { secret: getJwtSecret(), subject: String(user.id), algorithm: 'HS256', expiresIn },
    );

    const refreshToken = randomBytes(48).toString('base64url');
    await manager.getRepository(RefreshToken).insert({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + refreshTokenTtlMs()),
      revokedAt: null,
    });

    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn };
  }
}
