/**
 * DATA TRANSFER OBJECT — create-task.dto.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A DTO?
 * A Data Transfer Object (DTO) is a class that describes the shape and
 * validation rules for incoming data (request body, query params, etc.).
 * Unlike plain interfaces, DTO classes survive TypeScript compilation and
 * can carry decorator metadata that ValidationPipe reads at runtime.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   ...Guard → Interceptor → ★ Pipe (ValidationPipe reads this DTO) → Controller
 *   When a POST /tasks request arrives, ValidationPipe:
 *     1. Sees @Body() dto: CreateTaskDto on the handler parameter.
 *     2. Reflects on CreateTaskDto's class-validator decorators.
 *     3. Validates the raw JSON body against those rules.
 *     4. Throws BadRequestException (400) with field-level error messages
 *        if validation fails — before the handler ever runs.
 *
 * WHAT THIS FILE DOES:
 * Defines the allowed fields for creating a task:
 *   title       — required string, minimum 2 characters.
 *   description — optional string, no length constraint.
 *
 * CLASS-VALIDATOR DECORATORS USED:
 *   @IsString()    — value must be a string type.
 *   @IsNotEmpty()  — string cannot be empty ("").
 *   @MinLength(2)  — string must have at least 2 characters.
 *   @IsOptional()  — field may be absent or undefined.
 *
 * SWAGGER DECORATORS:
 *   @ApiProperty()         — documents a required field in the Swagger UI.
 *   @ApiPropertyOptional() — documents an optional field.
 *
 * ValidationPipe OPTIONS (configured in main.ts):
 *   whitelist: true             — strips any field not listed in the DTO.
 *   forbidNonWhitelisted: true  — throws 400 if extra fields are sent instead
 *                                 of silently stripping them.
 *   transform: true             — converts the plain JSON object into an
 *                                 actual CreateTaskDto class instance.
 */
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTaskDto {
  @ApiProperty({ example: 'Buy groceries', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  declare title: string;

  @ApiPropertyOptional({ example: 'From the local market' })
  @IsString()
  @IsOptional()
  description?: string;
}
