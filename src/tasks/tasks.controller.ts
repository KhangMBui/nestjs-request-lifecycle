/**
 * TASKS CONTROLLER — tasks.controller.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A CONTROLLER?
 * Controllers handle incoming HTTP requests and return responses. They are
 * the "thin" layer between the HTTP world and the business logic in services.
 * Route handlers should do nothing more than: extract input → call service →
 * return result. All business logic belongs in the service.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Middleware → Guard → Interceptor → Pipe → ★ Controller → Service
 *   By the time a handler runs, @Body() has been validated by ValidationPipe,
 *   @Param(..., ParseTaskStatusPipe) has been normalized, and request.user
 *   has been populated by FakeAuthGuard.
 *
 * WHAT THIS FILE DOES:
 * Maps CRUD HTTP verbs to TasksService methods under the /tasks prefix:
 *   GET    /tasks                     → findAll(user)
 *   GET    /tasks/status/:status      → findByStatus(status, user)
 *   GET    /tasks/:id                 → findOne(id, user)
 *   POST   /tasks                     → create(dto, user)
 *   PATCH  /tasks/:id                 → update(id, dto, user)
 *   DELETE /tasks/:id                 → remove(id, user)
 *
 * KEY DECORATORS USED:
 *   @Controller('tasks')      — sets the route prefix for all handlers.
 *   @Get/:Post/:Patch/:Delete — maps an HTTP verb + optional sub-path.
 *   @Param('id')              — extracts a URL path variable.
 *   @Param('status', ParseTaskStatusPipe) — extracts + validates/transforms.
 *   @Body()                   — extracts and validates the request body (DTO).
 *   @CurrentUser()            — custom decorator reading request.user (set by guard).
 *   @ApiTags / @ApiOperation  — Swagger documentation decorators.
 *   @ApiBearerAuth()          — tells Swagger this controller needs a Bearer token.
 *
 * ROUTE ORDER NOTE:
 * GET /tasks/status/:status is declared BEFORE GET /tasks/:id. This matters
 * because Express route matching is first-come-first-served: if :id came first,
 * a request to /tasks/status/OPEN would match :id = "status" and then :status
 * would never be reached.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ParseTaskStatusPipe } from './pipes/parse-task-status.pipe';
import { TaskStatus } from './enums/task-status.enum';
import type { CurrentUserPayload } from 'src/common/interfaces/current-user-payload.interface';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

// type CurrentUserPayload = user & {
//   user: CurrentUserPayload;
// };

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly taskService: TasksService) {}

  @ApiOperation({ summary: 'Get all tasks' })
  @Get()
  findAll(@CurrentUser() user: CurrentUserPayload) {
    return this.taskService.findAll(user.id);
  }

  @ApiOperation({ summary: 'Get tasks by the given status' })
  @Get('status/:status')
  findByStatus(
    @Param('status', ParseTaskStatusPipe) status: TaskStatus,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.taskService.findByStatus(status, user.id);
  }

  @ApiOperation({ summary: 'Get a task with id' })
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.taskService.findOne(id, user.id);
  }

  @ApiOperation({ summary: 'Create a task' })
  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: CurrentUserPayload) {
    return this.taskService.create(dto, user.id);
  }

  @ApiOperation({ summary: 'Update a task' })
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.taskService.update(id, dto, user.id);
  }

  @ApiOperation({ summary: 'Delete a task' })
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    this.taskService.remove(id, user.id);

    return {
      message: 'Task deleted successfully',
    };
  }
}
