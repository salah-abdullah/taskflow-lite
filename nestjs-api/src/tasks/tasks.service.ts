import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { AuthUser, ProjectsService } from '../projects/projects.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { FilterTasksDto } from './dto/filter-tasks.dto';
import { ListTasksDto } from './dto/list-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UserRole } from '../users/entities/user.entity';
import { Task, TaskPriority, TaskStatus } from './entities/task.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
    private readonly projectsService: ProjectsService,
  ) {}

  async findByProject(projectId: number, filter: FilterTasksDto, currentUser: AuthUser) {
    await this.projectsService.findOneAndAssertAccess(projectId, currentUser);
    return this.list({ projectId }, filter);
  }

  /** All tasks the caller may see (admins: everyone's), optionally narrowed to one project. */
  async findAll(filter: ListTasksDto, currentUser: AuthUser) {
    if (filter.projectId !== undefined) {
      await this.projectsService.findOneAndAssertAccess(filter.projectId, currentUser);
      return this.list({ projectId: filter.projectId }, filter);
    }
    // Ownership is part of the query, like everywhere else.
    return this.list(
      currentUser.role === UserRole.ADMIN ? {} : { project: { ownerId: currentUser.id } },
      filter,
    );
  }

  private async list(base: FindOptionsWhere<Task>, filter: FilterTasksDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 10;
    const skip = (page - 1) * limit;

    if (filter.status) base.status = filter.status;
    if (filter.priority) base.priority = filter.priority;

    // An array is an OR: the text may match the title or the description.
    let where: FindOptionsWhere<Task> | FindOptionsWhere<Task>[] = base;
    if (filter.search) {
      // Escape LIKE wildcards so the user's text is matched literally.
      const pattern = `%${filter.search.replace(/[\\%_]/g, '\\$&')}%`;
      where = [
        { ...base, title: ILike(pattern) },
        { ...base, description: ILike(pattern) },
      ];
    }

    const [items, totalItems] = await this.taskRepo.findAndCount({
      where,
      order: { id: 'ASC' },
      skip,
      take: limit,
    });

    return {
      items,
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    };
  }

  async createForProject(projectId: number, dto: CreateTaskDto, currentUser: AuthUser) {
    await this.projectsService.findOneAndAssertAccess(projectId, currentUser);
    return this.taskRepo.save(
      this.taskRepo.create({
        title: dto.title,
        description: dto.description,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        projectId,
      }),
    );
  }

  /** Ownership is part of the query; someone else's task looks the same as a missing one. */
  private async findAccessibleTask(taskId: number, currentUser: AuthUser): Promise<Task> {
    const task = await this.taskRepo.findOne({
      where:
        currentUser.role === UserRole.ADMIN
          ? { id: taskId }
          : { id: taskId, project: { ownerId: currentUser.id } },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(taskId: number, dto: UpdateTaskDto, currentUser: AuthUser) {
    const task = await this.findAccessibleTask(taskId, currentUser);

    if (dto.title !== undefined) task.title = dto.title;
    if (dto.description !== undefined) task.description = dto.description;
    if (dto.status !== undefined) task.status = dto.status;
    if (dto.priority !== undefined) task.priority = dto.priority;

    return this.taskRepo.save(task);
  }

  async remove(taskId: number, currentUser: AuthUser): Promise<void> {
    const task = await this.findAccessibleTask(taskId, currentUser);
    await this.taskRepo.remove(task);
  }
}
