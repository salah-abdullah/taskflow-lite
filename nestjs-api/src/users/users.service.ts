import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity';
import { AuthUser } from '../projects/projects.service';
import { Task, TaskStatus } from '../tasks/entities/task.entity';
import { ListUsersDto } from './dto/list-users.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
  ) {}

  /** Updates only the caller's own name/email; role and password are not editable here. */
  async updateProfile(currentUser: AuthUser, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({ where: { id: currentUser.id } });
    if (!user) throw new UnauthorizedException('The token is invalid or expired');

    if (dto.email !== undefined) {
      const email = dto.email.toLowerCase();
      if (email !== user.email) {
        if (await this.userRepo.findOne({ where: { email } })) {
          throw new ConflictException('Email is already registered');
        }
        user.email = email;
      }
    }
    if (dto.name !== undefined) user.name = dto.name;
    await this.userRepo.save(user);
    return this.getProfile(currentUser);
  }

  /** Admin only (enforced by the controller): paged list of all users, never with credentials. */
  async findAll(filter: ListUsersDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 10;
    const base: FindOptionsWhere<User> = filter.role ? { role: filter.role } : {};

    let where: FindOptionsWhere<User> | FindOptionsWhere<User>[] = base;
    if (filter.search) {
      // Escape LIKE wildcards so the user's text is matched literally.
      const pattern = `%${filter.search.replace(/[\\%_]/g, '\\$&')}%`;
      where = [
        { ...base, name: ILike(pattern) },
        { ...base, email: ILike(pattern) },
      ];
    }

    const [users, totalItems] = await this.userRepo.findAndCount({
      where,
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      items: users.map((u) => this.toResponse(u)),
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    };
  }

  /**
   * Admin only. Admins cannot change their own role, so at least one admin always remains. The
   * target's current access token keeps the old role until it expires (it is carried in the JWT).
   */
  async updateRole(currentUser: AuthUser, id: number, dto: UpdateRoleDto) {
    if (id === currentUser.id) {
      throw new BadRequestException('You cannot change your own role');
    }
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    user.role = dto.role;
    return this.toResponse(await this.userRepo.save(user));
  }

  private toResponse(user: User) {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  /** The caller's own profile. Stats cover projects they own, for admins too. */
  async getProfile(currentUser: AuthUser) {
    const user = await this.userRepo.findOne({ where: { id: currentUser.id } });
    if (!user) throw new UnauthorizedException('The token is invalid or expired');

    const projects = await this.projectRepo.count({ where: { ownerId: user.id } });
    const rows = await this.taskRepo
      .createQueryBuilder('t')
      .innerJoin('t.project', 'p')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('p.ownerId = :ownerId', { ownerId: user.id })
      .groupBy('t.status')
      .getRawMany<{ status: TaskStatus; count: string }>();

    const byStatus = (s: TaskStatus) => Number(rows.find((r) => r.status === s)?.count ?? 0);
    const todo = byStatus(TaskStatus.TODO);
    const inProgress = byStatus(TaskStatus.IN_PROGRESS);
    const done = byStatus(TaskStatus.DONE);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      stats: { projects, totalTasks: todo + inProgress + done, todo, inProgress, done },
    };
  }
}
