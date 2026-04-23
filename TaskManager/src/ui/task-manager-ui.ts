// ============================================================
// UI Renderer — рендеринг інтерфейсу Task Manager
// ============================================================

import type {
  Task,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilterOptions,
  OperationResult,
} from '../models/task.model';
import { TaskStatus } from '../models/task.model';
import { TaskManager } from '../services/task-manager.service';

/**
 * Тип для запису в лозі консолі
 */
type LogEntryType = 'add' | 'update' | 'delete' | 'filter' | 'error' | 'info' | 'guard';

interface LogEntry {
  timestamp: string;
  type: LogEntryType;
  message: string;
}

/**
 * Маппінг статусів на назви (українською)
 */
const statusLabels: Record<TaskStatus, string> = {
  [TaskStatus.Todo]: 'Очікує',
  [TaskStatus.InProgress]: 'В роботі',
  [TaskStatus.Done]: 'Завершено',
  [TaskStatus.Cancelled]: 'Скасовано',
};

/**
 * Маппінг пріоритетів на назви (українською)
 */
const priorityLabels: Record<TaskPriority, string> = {
  low: 'Низький',
  medium: 'Середній',
  high: 'Високий',
  critical: 'Критичний',
};

/**
 * Клас UI-рендерера для Task Manager
 */
export class TaskManagerUI {
  private manager: TaskManager;
  private logEntries: LogEntry[] = [];
  private currentFilter: TaskFilterOptions = {};

  constructor(manager: TaskManager) {
    this.manager = manager;

    // Підписка на зміни
    this.manager.onChange((): void => {
      this.render();
    });
  }

  /**
   * Додавання запису до лога консолі
   */
  public addLog(type: LogEntryType, message: string): void {
    const now: Date = new Date();
    const timestamp: string = now.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    this.logEntries.unshift({ timestamp, type, message });
  }

  /**
   * Показ toast-повідомлення
   */
  private showToast(message: string, type: 'success' | 'error' | 'info'): void {
    const container: HTMLElement | null = document.getElementById('toast-container');
    if (!container) return;

    const toast: HTMLDivElement = document.createElement('div');
    toast.className = `toast toast--${type}`;

    const icons: Record<string, string> = { success: '✓', error: '✕', info: 'ℹ' };
    toast.innerHTML = `<span>${icons[type]}</span> ${this.escapeHtml(message)}`;
    container.appendChild(toast);

    setTimeout((): void => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
  }

  /**
   * Безпечне екранування HTML
   */
  private escapeHtml(text: string): string {
    const div: HTMLDivElement = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Форматування дати
   */
  private formatDate(date: Date): string {
    return date.toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  /**
   * Головний метод рендерингу
   */
  public render(): void {
    const app: HTMLElement | null = document.getElementById('app');
    if (!app) return;

    const filteredTasks: Task[] = this.manager.filterTasks(this.currentFilter);
    const stats: Record<TaskStatus, number> = this.manager.getStatistics();
    const totalTasks: number = this.manager.getTaskCount();

    app.innerHTML = `
      ${this.renderHeader()}
      ${this.renderStats(stats, totalTasks)}
      ${this.renderToolbar()}
      ${this.renderTaskGrid(filteredTasks)}
      ${this.renderConsoleLog()}
    `;

    this.attachEventListeners();
  }

  /**
   * Рендеринг заголовка
   */
  private renderHeader(): string {
    return `
      <header class="app-header">
        <h1>⚡ Task Manager</h1>
        <p>Типобезпечне керування задачами на TypeScript</p>
      </header>
    `;
  }

  /**
   * Рендеринг статистики
   */
  private renderStats(stats: Record<TaskStatus, number>, total: number): string {
    return `
      <div class="stats-bar">
        <div class="stat-card stat-card--total">
          <span class="stat-card__value">${total}</span>
          <span class="stat-card__label">Усього задач</span>
        </div>
        <div class="stat-card stat-card--todo">
          <span class="stat-card__value">${stats[TaskStatus.Todo]}</span>
          <span class="stat-card__label">Очікують</span>
        </div>
        <div class="stat-card stat-card--progress">
          <span class="stat-card__value">${stats[TaskStatus.InProgress]}</span>
          <span class="stat-card__label">В роботі</span>
        </div>
        <div class="stat-card stat-card--done">
          <span class="stat-card__value">${stats[TaskStatus.Done]}</span>
          <span class="stat-card__label">Завершено</span>
        </div>
        <div class="stat-card stat-card--cancelled">
          <span class="stat-card__value">${stats[TaskStatus.Cancelled]}</span>
          <span class="stat-card__label">Скасовано</span>
        </div>
      </div>
    `;
  }

  /**
   * Рендеринг панелі інструментів
   */
  private renderToolbar(): string {
    return `
      <div class="toolbar">
        <div class="toolbar__search">
          <span class="toolbar__search-icon">🔍</span>
          <input
            type="text"
            id="search-input"
            placeholder="Пошук задач за назвою або описом..."
            value="${this.escapeHtml(this.currentFilter.searchQuery || '')}"
          />
        </div>
        <select id="filter-status">
          <option value="">Усі статуси</option>
          ${Object.values(TaskStatus).map((s: TaskStatus): string =>
            `<option value="${s}" ${this.currentFilter.status === s ? 'selected' : ''}>${statusLabels[s]}</option>`
          ).join('')}
        </select>
        <select id="filter-priority">
          <option value="">Усі пріоритети</option>
          ${(['low', 'medium', 'high', 'critical'] as TaskPriority[]).map((p: TaskPriority): string =>
            `<option value="${p}" ${this.currentFilter.priority === p ? 'selected' : ''}>${priorityLabels[p]}</option>`
          ).join('')}
        </select>
        <button class="btn btn--primary" id="btn-add-task">＋ Нова задача</button>
      </div>
    `;
  }

  /**
   * Рендеринг сітки задач
   */
  private renderTaskGrid(tasks: ReadonlyArray<Task>): string {
    if (tasks.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state__icon">📋</div>
          <div class="empty-state__text">Задач не знайдено</div>
        </div>
      `;
    }

    const cards: string = tasks.map((task: Task, index: number): string => `
      <div class="task-card task-card--${task.priority}" style="animation-delay: ${index * 0.05}s">
        <div class="task-card__header">
          <div class="task-card__title">${this.escapeHtml(task.title)}</div>
          <div class="task-card__actions">
            <button class="btn--icon" data-action="edit" data-id="${task.id}" title="Редагувати">✏️</button>
            <button class="btn--icon" data-action="delete" data-id="${task.id}" title="Видалити">🗑️</button>
          </div>
        </div>
        <div class="task-card__description">${this.escapeHtml(task.description)}</div>
        <div class="task-card__meta">
          <span class="badge badge--${task.status}">${statusLabels[task.status]}</span>
          <span class="badge badge--${task.priority}">${priorityLabels[task.priority]}</span>
          <span class="task-card__date">
            📅 ${this.formatDate(task.createdAt)}
            ${task.completedAt ? `  ✅ ${this.formatDate(task.completedAt)}` : ''}
          </span>
        </div>
      </div>
    `).join('');

    return `<div class="task-grid">${cards}</div>`;
  }

  /**
   * Рендеринг консольного лога
   */
  private renderConsoleLog(): string {
    const entries: string = this.logEntries.map((entry: LogEntry): string => `
      <div class="console-log__entry">
        <span class="console-log__timestamp">${entry.timestamp}</span>
        <span class="console-log__type console-log__type--${entry.type}">${entry.type}</span>
        <span class="console-log__message">${this.escapeHtml(entry.message)}</span>
      </div>
    `).join('');

    return `
      <div class="console-section">
        <div class="console-section__title">
          Консоль операцій <span>TypeScript Demo</span>
        </div>
        <div class="console-log" id="console-log">
          ${entries.length > 0 ? entries : '<div class="console-log__entry"><span class="console-log__message" style="color: var(--text-muted);">Операції будуть відображатися тут...</span></div>'}
        </div>
      </div>
    `;
  }

  /**
   * Прив'язка обробників подій
   */
  private attachEventListeners(): void {
    // Пошук
    const searchInput: HTMLInputElement | null = document.getElementById('search-input') as HTMLInputElement | null;
    if (searchInput) {
      searchInput.addEventListener('input', (e: Event): void => {
        const target: HTMLInputElement = e.target as HTMLInputElement;
        this.currentFilter.searchQuery = target.value;
        this.addLog('filter', `Пошук: "${target.value}" — знайдено ${this.manager.filterTasks(this.currentFilter).length} задач`);
        this.render();
      });
    }

    // Фільтр за статусом
    const statusSelect: HTMLSelectElement | null = document.getElementById('filter-status') as HTMLSelectElement | null;
    if (statusSelect) {
      statusSelect.addEventListener('change', (e: Event): void => {
        const target: HTMLSelectElement = e.target as HTMLSelectElement;
        this.currentFilter.status = target.value ? (target.value as TaskStatus) : undefined;
        const label: string = target.value ? statusLabels[target.value as TaskStatus] : 'Усі';
        this.addLog('filter', `Фільтр за статусом: ${label} — знайдено ${this.manager.filterTasks(this.currentFilter).length} задач`);
        this.render();
      });
    }

    // Фільтр за пріоритетом
    const prioritySelect: HTMLSelectElement | null = document.getElementById('filter-priority') as HTMLSelectElement | null;
    if (prioritySelect) {
      prioritySelect.addEventListener('change', (e: Event): void => {
        const target: HTMLSelectElement = e.target as HTMLSelectElement;
        this.currentFilter.priority = target.value ? (target.value as TaskPriority) : undefined;
        const label: string = target.value ? priorityLabels[target.value as TaskPriority] : 'Усі';
        this.addLog('filter', `Фільтр за пріоритетом: ${label} — знайдено ${this.manager.filterTasks(this.currentFilter).length} задач`);
        this.render();
      });
    }

    // Кнопка додавання
    const addBtn: HTMLElement | null = document.getElementById('btn-add-task');
    if (addBtn) {
      addBtn.addEventListener('click', (): void => {
        this.showModal();
      });
    }

    // Делеговані кліки на картках (edit / delete)
    const grid: HTMLElement | null = document.querySelector('.task-grid') as HTMLElement | null;
    if (grid) {
      grid.addEventListener('click', (e: Event): void => {
        const target: HTMLElement = e.target as HTMLElement;
        const button: HTMLElement | null = target.closest('[data-action]') as HTMLElement | null;
        if (!button) return;

        const action: string | undefined = button.dataset['action'];
        const id: string | undefined = button.dataset['id'];
        if (!action || !id) return;

        if (action === 'delete') {
          this.handleDelete(id);
        } else if (action === 'edit') {
          this.showModal(id);
        }
      });
    }
  }

  /**
   * Показ модального вікна (додавання / редагування)
   */
  public showModal(taskId?: string): void {
    const existingTask: Task | undefined = taskId ? this.manager.getTaskById(taskId) : undefined;
    const isEdit: boolean = existingTask !== undefined;

    const overlay: HTMLDivElement = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal">
        <div class="modal__title">${isEdit ? '✏️ Редагувати задачу' : '✨ Нова задача'}</div>
        <form class="modal__form" id="task-form">
          <div class="form-group">
            <label for="task-title">Назва</label>
            <input type="text" id="task-title" required placeholder="Введіть назву задачі..." value="${isEdit && existingTask ? this.escapeHtml(existingTask.title) : ''}" />
          </div>
          <div class="form-group">
            <label for="task-description">Опис</label>
            <textarea id="task-description" required placeholder="Опишіть задачу...">${isEdit && existingTask ? this.escapeHtml(existingTask.description) : ''}</textarea>
          </div>
          <div class="form-group">
            <label for="task-status">Статус</label>
            <select id="task-status">
              ${Object.values(TaskStatus).map((s: TaskStatus): string =>
                `<option value="${s}" ${isEdit && existingTask && existingTask.status === s ? 'selected' : ''}>${statusLabels[s]}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="task-priority">Пріоритет</label>
            <select id="task-priority">
              ${(['low', 'medium', 'high', 'critical'] as TaskPriority[]).map((p: TaskPriority): string =>
                `<option value="${p}" ${isEdit && existingTask && existingTask.priority === p ? 'selected' : ''}>${priorityLabels[p]}</option>`
              ).join('')}
            </select>
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="btn-cancel">Скасувати</button>
            <button type="submit" class="btn btn--primary">${isEdit ? 'Зберегти' : 'Створити'}</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);

    // Анімація появи
    requestAnimationFrame((): void => {
      overlay.classList.add('active');
    });

    // Обробники
    const cancelBtn: HTMLElement | null = document.getElementById('btn-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', (): void => this.closeModal());
    }

    overlay.addEventListener('click', (e: Event): void => {
      if (e.target === overlay) this.closeModal();
    });

    const form: HTMLFormElement | null = document.getElementById('task-form') as HTMLFormElement | null;
    if (form) {
      form.addEventListener('submit', (e: Event): void => {
        e.preventDefault();
        if (isEdit && existingTask) {
          this.handleUpdate(existingTask.id);
        } else {
          this.handleAdd();
        }
        this.closeModal();
      });
    }
  }

  /**
   * Закриття модального вікна
   */
  private closeModal(): void {
    const overlay: HTMLElement | null = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      setTimeout((): void => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 250);
    }
  }

  /**
   * Обробка додавання задачі
   */
  private handleAdd(): void {
    const title: string = (document.getElementById('task-title') as HTMLInputElement).value.trim();
    const description: string = (document.getElementById('task-description') as HTMLTextAreaElement).value.trim();
    const status: TaskStatus = (document.getElementById('task-status') as HTMLSelectElement).value as TaskStatus;
    const priority: TaskPriority = (document.getElementById('task-priority') as HTMLSelectElement).value as TaskPriority;

    const input: CreateTaskInput = { title, description, status, priority };
    const result: OperationResult<Task> = this.manager.addTask(input);

    if (result.success) {
      this.addLog('add', `Додано задачу: "${result.data.title}" [${result.data.id}]`);
      this.showToast(`Задачу "${title}" успішно додано!`, 'success');
    } else {
      this.addLog('error', `Помилка додавання: ${result.error}`);
      this.showToast(result.error, 'error');
    }
  }

  /**
   * Обробка оновлення задачі
   */
  private handleUpdate(id: string): void {
    const title: string = (document.getElementById('task-title') as HTMLInputElement).value.trim();
    const description: string = (document.getElementById('task-description') as HTMLTextAreaElement).value.trim();
    const status: TaskStatus = (document.getElementById('task-status') as HTMLSelectElement).value as TaskStatus;
    const priority: TaskPriority = (document.getElementById('task-priority') as HTMLSelectElement).value as TaskPriority;

    const input: UpdateTaskInput = { id, title, description, status, priority };
    const result: OperationResult<Task> = this.manager.updateTask(input);

    if (result.success) {
      this.addLog('update', `Оновлено задачу: "${result.data.title}" [${id}]`);
      this.showToast(`Задачу "${title}" оновлено!`, 'success');
    } else {
      this.addLog('error', `Помилка оновлення: ${result.error}`);
      this.showToast(result.error, 'error');
    }
  }

  /**
   * Обробка видалення задачі
   */
  private handleDelete(id: string): void {
    const result: OperationResult<Task> = this.manager.deleteTask(id);

    if (result.success) {
      this.addLog('delete', `Видалено задачу: "${result.data.title}" [${id}]`);
      this.showToast(`Задачу "${result.data.title}" видалено!`, 'info');
    } else {
      this.addLog('error', `Помилка видалення: ${result.error}`);
      this.showToast(result.error, 'error');
    }
  }
}
