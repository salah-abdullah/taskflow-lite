import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthUser } from '../projects/projects.service';
import { UserRole } from '../users/entities/user.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { FilterTasksDto } from './dto/filter-tasks.dto';
import { ListTasksDto } from './dto/list-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks')
@ApiBearerAuth('bearerAuth')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.USER, UserRole.ADMIN)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('tasks')
  findAll(@Query() filter: ListTasksDto, @Req() req: { user: AuthUser }) {
    return this.tasksService.findAll(filter, req.user);
  }

  @Get('projects/:projectId/tasks')
  findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query() filter: FilterTasksDto,
    @Req() req: { user: AuthUser },
  ) {
    return this.tasksService.findByProject(projectId, filter, req.user);
  }

  @Post('projects/:projectId/tasks')
  createForProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateTaskDto,
    @Req() req: { user: AuthUser },
  ) {
    return this.tasksService.createForProject(projectId, dto, req.user);
  }

  @Patch('tasks/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskDto,
    @Req() req: { user: AuthUser },
  ) {
    return this.tasksService.update(id, dto, req.user);
  }

  @Delete('tasks/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: { user: AuthUser }) {
    return this.tasksService.remove(id, req.user);
  }
}
