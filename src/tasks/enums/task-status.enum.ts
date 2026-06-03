/**
 * ENUM — task-status.enum.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A TYPESCRIPT ENUM?
 * An enum is a named set of constants. Unlike interfaces, enums compile to
 * real JavaScript objects, so you can iterate over them at runtime:
 *   Object.values(TaskStatus) → ['OPEN', 'IN_PROGRESS', 'DONE']
 *
 * This runtime availability is what makes enums useful for validation in
 * class-validator (@IsEnum(TaskStatus)) and in custom pipes.
 *
 * WHAT THIS FILE DOES:
 * Defines the three lifecycle states a task can be in.
 * Used by:
 *   - Task interface      — type-safe status field
 *   - TasksService.create — new tasks always start as OPEN
 *   - UpdateTaskDto        — @IsEnum(TaskStatus) validates incoming status
 *   - ParseTaskStatusPipe  — Object.values(TaskStatus) drives the allowlist
 *   - TasksService.findByStatus — filters tasks by this enum value
 *
 * STRING ENUM VALUES:
 * Assigning string values ('OPEN' = 'OPEN') means the enum member and its
 * value are the same string. This makes database storage, API responses, and
 * URL parameters human-readable rather than numeric (0, 1, 2).
 */
export enum TaskStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}
