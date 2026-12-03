import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';

const BCRYPT_COST = 10;

/**
 * Bootstrap for the first admin: when ADMIN_EMAIL and ADMIN_PASSWORD are set, that account is
 * created as ADMIN if missing, or promoted if it already exists (its password is never touched).
 * Mirrors AdminSeeder in the Spring API.
 */
@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(@InjectRepository(User) private readonly userRepo: Repository<User>) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email && !password) return;
    if (!email || !password) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set together.');
    }
    if (email.length > 150 || !/^[^@\s]+@[^@\s]+$/.test(email)) {
      throw new Error('ADMIN_EMAIL is not a valid email address.');
    }
    if (password.length < 8 || password.length > 72) {
      throw new Error('ADMIN_PASSWORD must be 8 to 72 characters long.');
    }

    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      if (existing.role !== UserRole.ADMIN) {
        existing.role = UserRole.ADMIN;
        await this.userRepo.save(existing);
        this.logger.log(`Promoted ${email} to ADMIN`);
      }
      return;
    }
    try {
      await this.userRepo.save(
        this.userRepo.create({
          name: 'Admin',
          email,
          passwordHash: await bcrypt.hash(password, BCRYPT_COST),
          role: UserRole.ADMIN,
        }),
      );
      this.logger.log(`Created admin ${email}`);
    } catch (err) {
      // Both APIs start together and share the database: the other one may have just created it.
      if (!(await this.userRepo.findOne({ where: { email } }))) throw err;
    }
  }
}
