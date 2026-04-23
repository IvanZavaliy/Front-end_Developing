// ============================================================
// Type Guards — перевірка типів під час виконання
// ============================================================

import type { Task, TaskPriority } from '../models/task.model';
import { TaskStatus } from '../models/task.model';

/**
 * Допустимі значення TaskStatus
 */
const validStatuses: readonly string[] = Object.values(TaskStatus);

/**
 * Допустимі значення TaskPriority
 */
const validPriorities: readonly TaskPriority[] = ['low', 'medium', 'high', 'critical'];

/**
 * Type guard: перевіряє, чи є об'єкт задачею (Task)
 * Використовується для безпечної роботи з невідомими даними.
 */
export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  return (
    typeof obj['id'] === 'string' &&
    typeof obj['title'] === 'string' &&
    typeof obj['description'] === 'string' &&
    typeof obj['status'] === 'string' &&
    validStatuses.includes(obj['status'] as string) &&
    typeof obj['priority'] === 'string' &&
    validPriorities.includes(obj['priority'] as TaskPriority) &&
    obj['createdAt'] instanceof Date &&
    (obj['completedAt'] === undefined || obj['completedAt'] instanceof Date)
  );
}

/**
 * Type guard: перевіряє, чи є значення валідним TaskStatus
 */
export function isValidTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && validStatuses.includes(value);
}

/**
 * Type guard: перевіряє, чи є значення валідним TaskPriority
 */
export function isValidTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && validPriorities.includes(value as TaskPriority);
}
