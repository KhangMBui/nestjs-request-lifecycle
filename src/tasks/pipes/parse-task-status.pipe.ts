/**
 * CUSTOM PIPE — parse-task-status.pipe.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A PIPE?
 * A pipe implements PipeTransform and runs BEFORE the controller handler
 * receives its arguments. Pipes serve two purposes:
 *   1. TRANSFORMATION — convert input into the desired type/shape.
 *      e.g. parse "123" (string from URL) → 123 (number), or
 *           parse "open" → "OPEN" (normalise case).
 *   2. VALIDATION — throw an exception if the value is unacceptable.
 *      e.g. reject "INVALID_STATUS" before the handler sees it.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Guard → Interceptor → ★ Pipe → Controller handler
 *   The pipe runs on a specific parameter, not on the whole request.
 *   If it throws, the exception filter catches it and returns 400.
 *
 * WHAT THIS FILE DOES:
 * ParseTaskStatusPipe is applied per-parameter on the :status route param:
 *   @Param('status', ParseTaskStatusPipe) status: TaskStatus
 *
 * It:
 *   1. Receives the raw URL segment as a string (e.g. "OPEN", "done").
 *   2. Uppercases the value so the route is case-insensitive on input.
 *   3. Checks it against Object.values(TaskStatus) = ['OPEN','IN_PROGRESS','DONE'].
 *   4. Returns the normalized value cast to TaskStatus, or throws BadRequestException.
 *
 * NOTE — CASE SENSITIVITY BUG TO EXPLORE:
 * isStatusValid() checks the ORIGINAL value (before toUpperCase), so lowercase
 * input like "open" will always fail. The fix would be to pass normalizedValue
 * to isStatusValid(). This is left as-is for learning purposes.
 *
 * PIPE vs. VALIDATION PIPE:
 * ValidationPipe (global) handles class-based DTOs with decorator metadata.
 * ParseTaskStatusPipe handles a single URL param that is not a DTO class.
 * Use custom pipes for single-value transformation/validation like this.
 */
import { BadRequestException, PipeTransform } from '@nestjs/common';
import { TaskStatus } from '../enums/task-status.enum';

/***
 * This pipe receives the raw route parameter: "open" (for example)
 * Then transform it (to uppercase): value = value.toUpperCase()
 * so it becomes: OPEN
 * then check if the value is allowed; throw exception if caught
 */
export class ParseTaskStatusPipe implements PipeTransform {
  private readonly allowedStatuses = Object.values(TaskStatus);

  transform(value: string): TaskStatus {
    const normalizedValue = value.toUpperCase();

    if (!this.isStatusValid(value)) {
      throw new BadRequestException(
        `"${value}" is not a valid task status. Allowed statuses: ${this.allowedStatuses.join(', ')}`,
      );
    }

    return normalizedValue as TaskStatus;
  }

  private isStatusValid(status: string): boolean {
    return this.allowedStatuses.includes(status as TaskStatus);
  }
}
