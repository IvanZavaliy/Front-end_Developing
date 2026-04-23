// ============================================================
// Тестові задачі — щонайменше 8 задач
// ============================================================

import type { Task } from '../models/task.model';
import { TaskStatus } from '../models/task.model';

/**
 * Масив з 10 тестових задач для демонстрації роботи застосунку.
 */
export const testTasks: Task[] = [
  {
    id: 'task-001',
    title: 'Налаштувати середовище розробки',
    description: 'Встановити Node.js, TypeScript, Vite та необхідні розширення для VS Code.',
    status: TaskStatus.Done,
    priority: 'high',
    createdAt: new Date('2026-04-10T09:00:00'),
    completedAt: new Date('2026-04-10T12:00:00'),
  },
  {
    id: 'task-002',
    title: 'Спроєктувати архітектуру застосунку',
    description: 'Визначити структуру каталогів, моделі даних та інтерфейси основних компонентів.',
    status: TaskStatus.Done,
    priority: 'critical',
    createdAt: new Date('2026-04-11T08:30:00'),
    completedAt: new Date('2026-04-11T17:00:00'),
  },
  {
    id: 'task-003',
    title: 'Реалізувати модель задачі',
    description: 'Створити інтерфейс Task з усіма необхідними полями та типами.',
    status: TaskStatus.InProgress,
    priority: 'high',
    createdAt: new Date('2026-04-12T10:00:00'),
  },
  {
    id: 'task-004',
    title: 'Створити сервіс TaskManager',
    description: 'Реалізувати клас з методами CRUD, фільтрацією та обробкою помилок.',
    status: TaskStatus.InProgress,
    priority: 'high',
    createdAt: new Date('2026-04-12T14:00:00'),
  },
  {
    id: 'task-005',
    title: 'Додати type guards',
    description: 'Реалізувати функції перевірки типів для Task, TaskStatus та TaskPriority.',
    status: TaskStatus.Todo,
    priority: 'medium',
    createdAt: new Date('2026-04-13T09:00:00'),
  },
  {
    id: 'task-006',
    title: 'Написати unit-тести',
    description: 'Покрити тестами основні методи TaskManager: додавання, оновлення, видалення, фільтрація.',
    status: TaskStatus.Todo,
    priority: 'medium',
    createdAt: new Date('2026-04-14T08:00:00'),
  },
  {
    id: 'task-007',
    title: 'Оформити UI інтерфейс',
    description: 'Створити привабливий браузерний інтерфейс для керування задачами.',
    status: TaskStatus.Todo,
    priority: 'low',
    createdAt: new Date('2026-04-15T10:00:00'),
  },
  {
    id: 'task-008',
    title: 'Оптимізувати продуктивність',
    description: 'Перевірити та покращити швидкість рендерингу великих списків задач.',
    status: TaskStatus.Todo,
    priority: 'low',
    createdAt: new Date('2026-04-16T09:00:00'),
  },
  {
    id: 'task-009',
    title: 'Додати валідацію форм',
    description: 'Реалізувати перевірку введених даних під час створення та редагування задач.',
    status: TaskStatus.Cancelled,
    priority: 'medium',
    createdAt: new Date('2026-04-17T11:00:00'),
  },
  {
    id: 'task-010',
    title: 'Підготувати документацію',
    description: 'Написати README.md з описом проєкту, інструкцією запуску та прикладами використання.',
    status: TaskStatus.Todo,
    priority: 'critical',
    createdAt: new Date('2026-04-18T08:00:00'),
  },
];
