/**
 * DATA TRANSFER OBJECT — update-task.dto.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS AN UPDATE DTO?
 * Update DTOs represent a partial change to a resource. All fields are
 * optional because a PATCH request should only update what was sent.
 * This is in contrast to PUT (which replaces the entire resource) where
 * all required fields must be present.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Same as CreateTaskDto — ValidationPipe validates the @Body() for PATCH
 * /tasks/:id requests before the handler runs.
 *
 * WHAT THIS FILE DOES:
 * Defines the allowed fields for partially updating a task:
 *   title       — optional string, minimum 2 characters if provided.
 *   description — optional string.
 *   status      — optional enum value; must be one of TaskStatus values.
 *
 * CLASS-VALIDATOR DECORATORS:
 *   @IsEnum(TaskStatus) — value must exactly match one of the enum members:
 *                         'OPEN' | 'IN_PROGRESS' | 'DONE'.
 *                         Combined with @IsOptional() it is only checked
 *                         when the field is present.
 *
 * ALTERNATIVE PATTERN — PartialType:
 * NestJS provides PartialType(CreateTaskDto) from @nestjs/mapped-types which
 * automatically makes all CreateTaskDto fields optional without repeating them.
 * This file defines fields explicitly to show the decorators for learning.
 */
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { TaskStatus } from '../enums/task-status.enum';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTaskDto {
  @ApiPropertyOptional({ example: 'Buy groceries', minLength: 2 })
  @IsString()
  @IsOptional()
  @MinLength(2)
  title?: string;

  @ApiPropertyOptional({ example: 'Buy groceries description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'DONE' })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
