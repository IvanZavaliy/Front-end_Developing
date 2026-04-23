// ============================================================
// main.ts — Точка входу застосунку Task Manager
// Демонстрація: TypeScript — types, interfaces, generics,
// utility types, union types, type guards, typed functions
// ============================================================

import './style.css';

import type {
  Task,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
  OperationResult,
} from './models/task.model';
import { TaskStatus } from './models/task.model';
import { TaskManager } from './services/task-manager.service';
import { testTasks } from './data/test-tasks';
import { isTask, isValidTaskStatus, isValidTaskPriority } from './guards/task.guards';
import { findById } from './utils/generic-utils';
import { TaskManagerUI } from './ui/task-manager-ui';

// ============================================================
// 1. Ініціалізація TaskManager з тестовими даними
// ============================================================
const manager: TaskManager = new TaskManager(testTasks);
const ui: TaskManagerUI = new TaskManagerUI(manager);

// ============================================================
// 2. Демонстрація операцій (виводяться в консоль UI)
// ============================================================

function runDemonstrations(): void {
  // --- 2.1 Демонстрація type guard ---
  ui.addLog('guard', '=== Демонстрація Type Guards ===');

  const validTask: unknown = testTasks[0];
  ui.addLog('guard', `isTask(testTasks[0]) = ${isTask(validTask)} ✓`);

  const invalidObj: unknown = { name: 'not a task', value: 42 };
  ui.addLog('guard', `isTask({name: 'not a task'}) = ${isTask(invalidObj)} ✕`);

  ui.addLog('guard', `isValidTaskStatus('todo') = ${isValidTaskStatus('todo')} ✓`);
  ui.addLog('guard', `isValidTaskStatus('invalid') = ${isValidTaskStatus('invalid')} ✕`);
  ui.addLog('guard', `isValidTaskPriority('high') = ${isValidTaskPriority('high')} ✓`);
  ui.addLog('guard', `isValidTaskPriority('mega') = ${isValidTaskPriority('mega')} ✕`);

  // --- 2.2 Демонстрація generic findById ---
  ui.addLog('info', '=== Демонстрація Generic findById<T> ===');

  const foundTask: Task | undefined = findById<Task>(testTasks, 'task-003');
  if (foundTask) {
    ui.addLog('info', `findById('task-003') → "${foundTask.title}" [${foundTask.status}]`);
  }

  const notFound: Task | undefined = findById<Task>(testTasks, 'nonexistent');
  ui.addLog('info', `findById('nonexistent') → ${notFound === undefined ? 'undefined ✕' : notFound.title}`);

  // --- 2.3 Демонстрація додавання задачі ---
  ui.addLog('add', '=== Демонстрація додавання задачі ===');

  const newTaskInput: CreateTaskInput = {
    title: 'Інтеграційне тестування',
    description: 'Написати інтеграційні тести для API взаємодії між модулями.',
    status: TaskStatus.Todo,
    priority: 'high' as TaskPriority,
  };

  const addResult: OperationResult<Task> = manager.addTask(newTaskInput);
  if (addResult.success) {
    ui.addLog('add', `Успішно додано: "${addResult.data.title}" [id: ${addResult.data.id}]`);
  }

  // --- 2.4 Демонстрація оновлення задачі ---
  ui.addLog('update', '=== Демонстрація оновлення задачі ===');

  const updateInput: UpdateTaskInput = {
    id: 'task-003',
    status: TaskStatus.Done,
    priority: 'critical',
  };

  const updateResult: OperationResult<Task> = manager.updateTask(updateInput);
  if (updateResult.success) {
    ui.addLog('update', `Оновлено задачу "${updateResult.data.title}": статус → ${updateResult.data.status}, пріоритет → ${updateResult.data.priority}`);
    if (updateResult.data.completedAt) {
      ui.addLog('update', `Автоматично встановлено completedAt: ${updateResult.data.completedAt.toLocaleDateString('uk-UA')}`);
    }
  }

  // --- 2.5 Демонстрація помилки оновлення неіснуючої задачі ---
  ui.addLog('error', '=== Спроба оновити неіснуючу задачу ===');

  const errorUpdate: OperationResult<Task> = manager.updateTask({
    id: 'task-999',
    title: 'Неіснуюча задача',
  });
  if (!errorUpdate.success) {
    ui.addLog('error', `Помилка: ${errorUpdate.error}`);
  }

  // --- 2.6 Демонстрація видалення задачі ---
  ui.addLog('delete', '=== Демонстрація видалення задачі ===');

  const deleteResult: OperationResult<Task> = manager.deleteTask('task-009');
  if (deleteResult.success) {
    ui.addLog('delete', `Видалено задачу: "${deleteResult.data.title}" [id: ${deleteResult.data.id}]`);
  }

  // --- 2.7 Демонстрація помилки видалення неіснуючої задачі ---
  ui.addLog('error', '=== Спроба видалити неіснуючу задачу ===');

  const errorDelete: OperationResult<Task> = manager.deleteTask('task-999');
  if (!errorDelete.success) {
    ui.addLog('error', `Помилка: ${errorDelete.error}`);
  }

  // --- 2.8 Демонстрація фільтрації задач ---
  ui.addLog('filter', '=== Демонстрація фільтрації задач ===');

  const todoTasks: Task[] = manager.getTasksByStatus(TaskStatus.Todo);
  ui.addLog('filter', `Задачі зі статусом "Очікує": ${todoTasks.length} шт. → [${todoTasks.map((t: Task): string => `"${t.title}"`).join(', ')}]`);

  const highPriorityTasks: Task[] = manager.getTasksByPriority('high');
  ui.addLog('filter', `Задачі з пріоритетом "Високий": ${highPriorityTasks.length} шт. → [${highPriorityTasks.map((t: Task): string => `"${t.title}"`).join(', ')}]`);

  const combinedFilter: Task[] = manager.filterTasks({
    status: TaskStatus.Done,
    priority: 'critical',
  });
  ui.addLog('filter', `Комбінований фільтр (Done + Critical): ${combinedFilter.length} шт. → [${combinedFilter.map((t: Task): string => `"${t.title}"`).join(', ')}]`);

  // --- 2.9 Статистика ---
  ui.addLog('info', '=== Статистика задач ===');
  const stats: Record<TaskStatus, number> = manager.getStatistics();
  ui.addLog('info', `Усього: ${manager.getTaskCount()} | Очікує: ${stats[TaskStatus.Todo]} | В роботі: ${stats[TaskStatus.InProgress]} | Завершено: ${stats[TaskStatus.Done]} | Скасовано: ${stats[TaskStatus.Cancelled]}`);
}

// ============================================================
// 3. Запуск
// ============================================================
runDemonstrations();
ui.render();
