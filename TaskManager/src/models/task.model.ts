// ============================================================
// Task Model — типи, інтерфейси, utility types
// ============================================================

/**
 * Статус задачі (const object замість enum для сумісності з erasableSyntaxOnly)
 */
export const TaskStatus = {
  Todo: 'todo',
  InProgress: 'in-progress',
  Done: 'done',
  Cancelled: 'cancelled',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

/**
 * Union type для пріоритету задачі (string literal types)
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

/**
 * Основний інтерфейс задачі
 */
export interface Task {
  readonly id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  readonly createdAt: Date;
  completedAt?: Date; // опціонально
}

/**
 * Тип для створення нової задачі.
 * Поля id, createdAt генеруються автоматично, completedAt опціональний.
 * Використано Omit для виключення полів, що генеруються.
 */
export type CreateTaskInput = Omit<Task, 'id' | 'createdAt' | 'completedAt'>;

/**
 * Тип для оновлення задачі.
 * Використано Partial + Pick: потрібен id, решта — опціональні.
 */
export type UpdateTaskInput = Pick<Task, 'id'> & Partial<Omit<Task, 'id' | 'createdAt'>>;

/**
 * Інтерфейс для об'єкта, який має id (для generic-функції)
 */
export interface Identifiable {
  readonly id: string;
}

/**
 * Тип для результату операції — успіх або помилка
 */
export type OperationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Тип для опцій фільтрації
 */
export interface TaskFilterOptions {
  status?: TaskStatus;
  priority?: TaskPriority;
  searchQuery?: string;
}
