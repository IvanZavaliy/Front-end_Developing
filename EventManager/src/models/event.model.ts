// ============================================================
// Event Model — типи, інтерфейси, discriminated union,
// generics, utility types, conditional types, mapped types
// ============================================================

// ---- Const-об'єкти замість enum (erasableSyntaxOnly) ----

/**
 * Тип події (дискримінатор для discriminated union)
 */
export const EventType = {
  Meeting: 'meeting',
  Task: 'task',
  Reminder: 'reminder',
} as const;

export type EventType = (typeof EventType)[keyof typeof EventType];

/**
 * Пріоритет події
 */
export const EventPriority = {
  Low: 'low',
  Medium: 'medium',
  High: 'high',
  Critical: 'critical',
} as const;

export type EventPriority = (typeof EventPriority)[keyof typeof EventPriority];

/**
 * Статус події
 */
export const EventStatus = {
  Scheduled: 'scheduled',
  InProgress: 'in-progress',
  Completed: 'completed',
  Cancelled: 'cancelled',
} as const;

export type EventStatus = (typeof EventStatus)[keyof typeof EventStatus];

// ============================================================
// Базова модель події — інтерфейс зі спільними полями
// ============================================================

/**
 * Інтерфейс BaseEvent — спільні поля для всіх типів подій.
 * Використовує readonly для незмінних полів (id, createdAt).
 */
export interface BaseEvent {
  readonly id: string;
  readonly type: EventType;
  title: string;
  description: string;
  status: EventStatus;
  priority: EventPriority;
  startDate: Date;
  endDate?: Date;
  readonly createdAt: Date;
}

// ============================================================
// Спеціалізовані типи подій — discriminated union members
// ============================================================

/**
 * MeetingEvent — подія-зустріч.
 * Дискримінатор: type = 'meeting'.
 * Спеціалізовані поля: participants, location, isOnline, meetingLink.
 */
export interface MeetingEvent extends BaseEvent {
  readonly type: typeof EventType.Meeting;
  participants: readonly string[];
  location: string;
  isOnline: boolean;
  meetingLink?: string;
}

/**
 * TaskEvent — подія-завдання.
 * Дискримінатор: type = 'task'.
 * Спеціалізовані поля: assignee, deadline, completionPercent.
 */
export interface TaskEvent extends BaseEvent {
  readonly type: typeof EventType.Task;
  assignee: string;
  deadline: Date;
  completionPercent: number;
}

/**
 * ReminderEvent — подія-нагадування.
 * Дискримінатор: type = 'reminder'.
 * Спеціалізовані поля: reminderTime, isRecurring, recurringInterval.
 */
export interface ReminderEvent extends BaseEvent {
  readonly type: typeof EventType.Reminder;
  reminderTime: Date;
  isRecurring: boolean;
  recurringInterval?: 'daily' | 'weekly' | 'monthly';
}

// ============================================================
// Discriminated Union — об'єднання всіх типів подій
// ============================================================

/**
 * AppEvent — discriminated union для всіх подій.
 * Дискримінатором є поле `type`.
 */
export type AppEvent = MeetingEvent | TaskEvent | ReminderEvent;

// ============================================================
// Інтерфейс Identifiable — для generic constraints
// ============================================================

/**
 * Інтерфейс для об'єктів, що мають поле id.
 * Використовується як generic constraint для функцій пошуку.
 */
export interface Identifiable {
  readonly id: string;
}

// ============================================================
// Utility Types — створення/оновлення подій
// ============================================================

/**
 * Допоміжний conditional type для розподілу Omit по discriminated union.
 * Забезпечує коректну роботу зі спеціалізованими полями кожного типу події.
 */
type DistributiveOmit<T, K extends PropertyKey> = T extends T ? Omit<T, K> : never;

/**
 * CreateEventInput — тип для створення нової події.
 * Службові поля (id, createdAt) генеруються автоматично.
 * Використовує DistributiveOmit для коректного розподілу по union типах.
 */
export type CreateEventInput = DistributiveOmit<AppEvent, 'id' | 'createdAt'>;

/**
 * UpdateEventInput — тип для часткового оновлення події.
 * Потрібен id, решта полів — опціональні.
 * Використовує Pick + Partial + Omit.
 */
export type UpdateEventInput = Pick<AppEvent, 'id'> & Partial<Omit<AppEvent, 'id' | 'createdAt' | 'type'>>;

// ============================================================
// Conditional Type — вибір типу за EventType
// ============================================================

/**
 * Conditional type: витягує конкретний тип події з AppEvent за значенням EventType.
 * Наприклад: ExtractEventByType<'meeting'> → MeetingEvent.
 */
export type ExtractEventByType<T extends EventType> =
  T extends typeof EventType.Meeting ? MeetingEvent :
  T extends typeof EventType.Task ? TaskEvent :
  T extends typeof EventType.Reminder ? ReminderEvent :
  never;

// ============================================================
// Mapped Type — словник подій, згрупованих за типом
// ============================================================

/**
 * EventMap — Record-подібний mapped type, де ключ — EventType, значення — масив подій відповідного типу.
 * Використовує mapped types та conditional types одночасно.
 */
export type EventMap = {
  [K in EventType]: ExtractEventByType<K>[];
};

// ============================================================
// Readonly версії типів
// ============================================================

/**
 * ReadonlyEvent — повністю іммутабельна версія AppEvent.
 * Використовує вбудований Readonly<T>.
 */
export type ReadonlyEvent = Readonly<AppEvent>;

// ============================================================
// Результат операції — discriminated union
// ============================================================

/**
 * OperationResult — результат будь-якої операції.
 * Discriminated union: success: true → data, success: false → error.
 */
export type OperationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ============================================================
// Опції фільтрації подій
// ============================================================

/**
 * EventFilterOptions — опції для фільтрації подій.
 */
export interface EventFilterOptions {
  type?: EventType;
  status?: EventStatus;
  priority?: EventPriority;
  searchQuery?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

// ============================================================
// Тип для event summary (Mapped Type)
// ============================================================

/**
 * EventSummary — зведена інформація про подію.
 * Mapped type з Pick-подібною поведінкою — витягує лише ключові поля.
 */
export type EventSummary = Pick<BaseEvent, 'id' | 'type' | 'title' | 'status' | 'priority'>;
