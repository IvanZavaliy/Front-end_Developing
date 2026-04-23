// ============================================================
// TaskManager — клас для керування списком задач
// ============================================================

import type {
  Task,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
  OperationResult,
  TaskFilterOptions,
} from '../models/task.model';
import { TaskStatus } from '../models/task.model';
import { findById, filterItems, generateId } from '../utils/generic-utils';
import { isTask } from '../guards/task.guards';

/**
 * Тип callback-функції для підписки на зміни
 */
type ChangeListener = (tasks: ReadonlyArray<Task>) => void;

/**
 * Клас TaskManager — сервіс для CRUD операцій над задачами.
 * Реалізує типобезпечне управління задачами з обробкою помилок.
 */
export class TaskManager {
  private tasks: Task[] = [];
  private listeners: ChangeListener[] = [];

  constructor(initialTasks: Task[] = []) {
    this.tasks = [...initialTasks];
  }

  /**
   * Підписка на зміни у списку задач
   */
  public onChange(listener: ChangeListener): () => void {
    this.listeners.push(listener);
    return (): void => {
      this.listeners = this.listeners.filter((l: ChangeListener): boolean => l !== listener);
    };
  }

  /**
   * Повідомлення всіх підписників про зміни
   */
  private notifyListeners(): void {
    const snapshot: ReadonlyArray<Task> = [...this.tasks];
    this.listeners.forEach((listener: ChangeListener): void => listener(snapshot));
  }

  /**
   * Отримання всіх задач
   */
  public getAllTasks(): ReadonlyArray<Task> {
    return [...this.tasks];
  }

  /**
   * Отримання задачі за id (використовує generic findById)
   */
  public getTaskById(id: string): Task | undefined {
    return findById<Task>(this.tasks, id);
  }

  /**
   * Додавання нової задачі.
   * Поля id та createdAt генеруються автоматично.
   */
  public addTask(input: CreateTaskInput): OperationResult<Task> {
    const newTask: Task = {
      id: generateId(),
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      createdAt: new Date(),
    };

    // Перевірка type guard
    if (!isTask(newTask)) {
      return { success: false, error: 'Створений об\'єкт не є валідною задачею' };
    }

    this.tasks.push(newTask);
    this.notifyListeners();
    return { success: true, data: newTask };
  }

  /**
   * Оновлення задачі за id.
   * Використовує UpdateTaskInput (Partial + Pick).
   * Обробка помилки: спроба оновити неіснуючу задачу.
   */
  public updateTask(input: UpdateTaskInput): OperationResult<Task> {
    const index: number = this.tasks.findIndex((t: Task): boolean => t.id === input.id);

    if (index === -1) {
      return {
        success: false,
        error: `Задачу з id "${input.id}" не знайдено. Неможливо оновити неіснуючу задачу.`,
      };
    }

    const existingTask: Task = this.tasks[index];
    const updatedTask: Task = {
      ...existingTask,
      ...input,
      id: existingTask.id, // id не можна змінити
      createdAt: existingTask.createdAt, // createdAt не можна змінити
    };

    // Автоматичне встановлення completedAt при зміні статусу на Done
    if (input.status === TaskStatus.Done && !existingTask.completedAt) {
      updatedTask.completedAt = new Date();
    }

    // Видалення completedAt при відкатті статусу з Done
    if (input.status !== undefined && input.status !== TaskStatus.Done) {
      updatedTask.completedAt = undefined;
    }

    this.tasks[index] = updatedTask;
    this.notifyListeners();
    return { success: true, data: updatedTask };
  }

  /**
   * Видалення задачі за id.
   * Обробка помилки: спроба видалити неіснуючу задачу.
   */
  public deleteTask(id: string): OperationResult<Task> {
    const index: number = this.tasks.findIndex((t: Task): boolean => t.id === id);

    if (index === -1) {
      return {
        success: false,
        error: `Задачу з id "${id}" не знайдено. Неможливо видалити неіснуючу задачу.`,
      };
    }

    const [deletedTask]: Task[] = this.tasks.splice(index, 1);
    this.notifyListeners();
    return { success: true, data: deletedTask };
  }

  /**
   * Пошук задач за статусом
   */
  public getTasksByStatus(status: TaskStatus): Task[] {
    return filterItems<Task>(this.tasks, (task: Task): boolean => task.status === status);
  }

  /**
   * Пошук задач за пріоритетом
   */
  public getTasksByPriority(priority: TaskPriority): Task[] {
    return filterItems<Task>(this.tasks, (task: Task): boolean => task.priority === priority);
  }

  /**
   * Фільтрація задач з комбінованими опціями
   */
  public filterTasks(options: TaskFilterOptions): Task[] {
    return filterItems<Task>(this.tasks, (task: Task): boolean => {
      if (options.status !== undefined && task.status !== options.status) {
        return false;
      }
      if (options.priority !== undefined && task.priority !== options.priority) {
        return false;
      }
      if (options.searchQuery !== undefined && options.searchQuery.trim() !== '') {
        const query: string = options.searchQuery.toLowerCase();
        const matchesTitle: boolean = task.title.toLowerCase().includes(query);
        const matchesDescription: boolean = task.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDescription) {
          return false;
        }
      }
      return true;
    });
  }

  /**
   * Отримання кількості задач
   */
  public getTaskCount(): number {
    return this.tasks.length;
  }

  /**
   * Отримання статистики задач
   */
  public getStatistics(): Record<TaskStatus, number> {
    const stats: Record<TaskStatus, number> = {
      [TaskStatus.Todo]: 0,
      [TaskStatus.InProgress]: 0,
      [TaskStatus.Done]: 0,
      [TaskStatus.Cancelled]: 0,
    };

    this.tasks.forEach((task: Task): void => {
      stats[task.status]++;
    });

    return stats;
  }
}
