import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { UserRole } from '../users/entities/user.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
}

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
  ) {}

  async create(dto: CreateProjectDto, currentUser: AuthUser) {
    const saved = await this.projectRepo.save(
      this.projectRepo.create({
        name: dto.name,
        description: dto.description,
        ownerId: currentUser.id,
      }),
    );
    return {
      id: saved.id,
      name: saved.name,
      description: saved.description,
      ownerId: saved.ownerId,
    };
  }

  async findAll(currentUser: AuthUser, query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const where = currentUser.role === UserRole.ADMIN ? {} : { ownerId: currentUser.id };

    const [rows, totalItems] = await this.projectRepo.findAndCount({
      where,
      order: { id: 'ASC' },
      skip,
      take: limit,
    });

    return {
      items: rows.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        ownerId: p.ownerId,
      })),
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    };
  }

  /**
   * Ownership is checked in the query. A project that belongs to someone else is reported as
   * 404, not 403, so ids can't be probed. Admins can access every project.
   */
  async findOneAndAssertAccess(projectId: number, currentUser: AuthUser) {
    const where =
      currentUser.role === UserRole.ADMIN
        ? { id: projectId }
        : { id: projectId, ownerId: currentUser.id };
    const project = await this.projectRepo.findOne({ where });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async update(projectId: number, dto: UpdateProjectDto, currentUser: AuthUser) {
    const project = await this.findOneAndAssertAccess(projectId, currentUser);
    if (dto.name !== undefined) project.name = dto.name;
    if (dto.description !== undefined) project.description = dto.description;
    const saved = await this.projectRepo.save(project);
    return {
      id: saved.id,
      name: saved.name,
      description: saved.description,
      ownerId: saved.ownerId,
    };
  }
}
