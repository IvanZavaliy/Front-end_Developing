// ============================================================
// Type Guards — перевірка типів подій під час виконання
// ============================================================

import type {
  AppEvent,
  MeetingEvent,
  TaskEvent,
  ReminderEvent,
  EventType,
  EventStatus,
  EventPriority,
} from '../models/event.model';
import {
  EventType as ET,
  EventStatus as ES,
  EventPriority as EP,
} from '../models/event.model';

/**
 * Допустимі значення EventType
 */
const validEventTypes: readonly string[] = Object.values(ET);

/**
 * Допустимі значення EventStatus
 */
const validStatuses: readonly string[] = Object.values(ES);

/**
 * Допустимі значення EventPriority
 */
const validPriorities: readonly string[] = Object.values(EP);

// ============================================================
// Type Guard для базової перевірки AppEvent
// ============================================================

/**
 * Type guard: перевіряє, чи є об'єкт валідною подією (AppEvent).
 * Перевіряє спільні поля BaseEvent.
 */
export function isAppEvent(value: unknown): value is AppEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  const hasBaseFields: boolean =
    typeof obj['id'] === 'string' &&
    typeof obj['type'] === 'string' &&
    validEventTypes.includes(obj['type'] as string) &&
    typeof obj['title'] === 'string' &&
    typeof obj['description'] === 'string' &&
    typeof obj['status'] === 'string' &&
    validStatuses.includes(obj['status'] as string) &&
    typeof obj['priority'] === 'string' &&
    validPriorities.includes(obj['priority'] as string) &&
    obj['startDate'] instanceof Date &&
    obj['createdAt'] instanceof Date;

  if (!hasBaseFields) {
    return false;
  }

  // Перевіряємо спеціалізовані поля залежно від типу
  switch (obj['type']) {
    case ET.Meeting:
      return isMeetingEvent(value);
    case ET.Task:
      return isTaskEvent(value);
    case ET.Reminder:
      return isReminderEvent(value);
    default:
      return false;
  }
}

// ============================================================
// Type Guard для MeetingEvent
// ============================================================

/**
 * Type guard: перевіряє, чи є об'єкт подією-зустріччю (MeetingEvent).
 */
export function isMeetingEvent(value: unknown): value is MeetingEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  return (
    obj['type'] === ET.Meeting &&
    typeof obj['title'] === 'string' &&
    Array.isArray(obj['participants']) &&
    typeof obj['location'] === 'string' &&
    typeof obj['isOnline'] === 'boolean'
  );
}

// ============================================================
// Type Guard для TaskEvent
// ============================================================

/**
 * Type guard: перевіряє, чи є об'єкт подією-завданням (TaskEvent).
 */
export function isTaskEvent(value: unknown): value is TaskEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  return (
    obj['type'] === ET.Task &&
    typeof obj['title'] === 'string' &&
    typeof obj['assignee'] === 'string' &&
    obj['deadline'] instanceof Date &&
    typeof obj['completionPercent'] === 'number' &&
    obj['completionPercent'] >= 0 &&
    obj['completionPercent'] <= 100
  );
}

// ============================================================
// Type Guard для ReminderEvent
// ============================================================

/**
 * Type guard: перевіряє, чи є об'єкт подією-нагадуванням (ReminderEvent).
 */
export function isReminderEvent(value: unknown): value is ReminderEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  const validIntervals: readonly string[] = ['daily', 'weekly', 'monthly'];

  return (
    obj['type'] === ET.Reminder &&
    typeof obj['title'] === 'string' &&
    obj['reminderTime'] instanceof Date &&
    typeof obj['isRecurring'] === 'boolean' &&
    (obj['recurringInterval'] === undefined ||
      (typeof obj['recurringInterval'] === 'string' &&
        validIntervals.includes(obj['recurringInterval'])))
  );
}

// ============================================================
// Type Guards для валідації окремих полів
// ============================================================

/**
 * Type guard: перевіряє, чи є значення валідним EventType.
 */
export function isValidEventType(value: unknown): value is EventType {
  return typeof value === 'string' && validEventTypes.includes(value);
}

/**
 * Type guard: перевіряє, чи є значення валідним EventStatus.
 */
export function isValidEventStatus(value: unknown): value is EventStatus {
  return typeof value === 'string' && validStatuses.includes(value);
}

/**
 * Type guard: перевіряє, чи є значення валідним EventPriority.
 */
export function isValidEventPriority(value: unknown): value is EventPriority {
  return typeof value === 'string' && validPriorities.includes(value);
}
