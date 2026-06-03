/**
 * TASKS SERVICE — tasks.service.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A SERVICE?
 * A service is an @Injectable() provider that holds business logic. It sits
 * behind the controller and is where all data access, computation, and
 * validation-beyond-the-DTO happens. Services can inject other services,
 * repositories, or third-party clients.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Controller → ★ Service → (repository / database / external API)
 *   In this app there is no database, so the service IS the data layer.
 *
 * WHAT THIS FILE DOES:
 * TasksService manages an in-memory Task[] array — a simple substitute for
 * a real database to keep this project focused on the NestJS lifecycle
 * rather than database configuration.
 *
 * Operations:
 *   findAll(userId)           — filters tasks by owner
 *   findByStatus(status, userId) — filters by status AND owner
 *   findOne(id, userId)       — finds by id+owner, throws NotFoundException if missing
 *   create(dto, userId)       — creates a new task with a random UUID id
 *   update(id, dto, userId)   — merges dto fields into the existing task
 *   remove(id, userId)        — splices the task out of the array
 *
 * SCOPE: DEFAULT (singleton)
 * The private tasks: Task[] array is the app's "database". Because the
 * service is a singleton, the same array is shared across all requests.
 * In a real app this would be replaced by TypeORM/Prisma/Mongoose calls.
 *
 * USER ISOLATION:
 * Every read and write operation scopes queries to userId, so users can
 * only see and modify their own tasks.
 *
 * EXCEPTION HANDLING:
 * Services throw NestJS HTTP exceptions (NotFoundException) directly. NestJS
 * maps these to the correct HTTP status codes, and HttpExceptionFilter catches
 * them to produce the consistent error envelope.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { Task } from './interfaces/task.interface';
import { randomUUID } from 'crypto';
import { TaskStatus } from './enums/task-status.enum';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  private tasks: Task[] = [];

  findAll(userId: string): Task[] {
    return this.tasks.filter((task) => task.userId === userId);
  }

  findByStatus(status: TaskStatus, userId: string): Task[] {
    return this.tasks.filter(
      (task) => task.status === status && task.userId === userId,
    );
  }

  findOne(id: string, userId: string): Task {
    const task = this.tasks.find(
      (task) => task.id === id && task.userId === userId,
    );

    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found.`);
    }

    return task;
  }

  create(dto: CreateTaskDto, userId: string): Task {
    const now = new Date();

    const task: Task = {
      id: randomUUID(),
      title: dto.title,
      description: dto.description,
      status: TaskStatus.OPEN,
      userId,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.push(task);

    return task;
  }

  update(id: string, dto: UpdateTaskDto, userId: string): Task {
    const task = this.findOne(id, userId);

    const now = new Date();

    Object.assign(task, {
      ...dto,
      updatedAt: now,
    });

    return task;
  }

  remove(id: string, userId: string): void {
    const task = this.findOne(id, userId);

    const index = this.tasks.indexOf(task);
    this.tasks.splice(index, 1);
  }
}
