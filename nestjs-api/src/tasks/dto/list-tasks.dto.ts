import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { FilterTasksDto } from './filter-tasks.dto';

/** Filters for GET /tasks (all of the caller's tasks): the project filter is optional. */
export class ListTasksDto extends FilterTasksDto {
  @ApiPropertyOptional({ minimum: 1, description: 'Only tasks of this project' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId?: number;
}
