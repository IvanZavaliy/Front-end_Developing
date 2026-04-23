// ============================================================
// EventManagerUI — DOM-рендеринг для браузерного інтерфейсу
// ============================================================

import type {
  AppEvent,
  MeetingEvent,
  TaskEvent,
  ReminderEvent,
  EventType,
  EventStatus,
  EventPriority,
  CreateEventInput,
  OperationResult,
} from '../models/event.model';
import {
  EventType as ET,
  EventStatus as ES,
  EventPriority as EP,
} from '../models/event.model';
import { EventManager } from '../services/event-manager.service';
import { isMeetingEvent, isTaskEvent, isReminderEvent } from '../guards/event.guards';

// ---- Тип для запису консольного логу ----
type LogType = 'add' | 'update' | 'delete' | 'filter' | 'error' | 'info' | 'guard' | 'generic' | 'map';

interface LogEntry {
  readonly timestamp: Date;
  readonly type: LogType;
  readonly message: string;
}

// ---- Мап-константи для відображення ----
const EVENT_TYPE_LABELS: Record<EventType, string> = {
  [ET.Meeting]: 'Зустріч',
  [ET.Task]: 'Завдання',
  [ET.Reminder]: 'Нагадування',
};

const EVENT_TYPE_ICONS: Record<EventType, string> = {
  [ET.Meeting]: '👥',
  [ET.Task]: '📋',
  [ET.Reminder]: '🔔',
};

const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  [ES.Scheduled]: 'Заплановано',
  [ES.InProgress]: 'В процесі',
  [ES.Completed]: 'Завершено',
  [ES.Cancelled]: 'Скасовано',
};

const EVENT_PRIORITY_LABELS: Record<EventPriority, string> = {
  [EP.Low]: 'Низький',
  [EP.Medium]: 'Середній',
  [EP.High]: 'Високий',
  [EP.Critical]: 'Критичний',
};

/**
 * Клас EventManagerUI — відповідає за рендеринг DOM-інтерфейсу.
 */
export class EventManagerUI {
  private manager: EventManager;
  private logs: LogEntry[] = [];
  private currentFilter: EventType | 'all' = 'all';
  private currentStatusFilter: EventStatus | 'all' = 'all';
  private searchQuery: string = '';

  constructor(manager: EventManager) {
    this.manager = manager;

    // Підписка на зміни
    this.manager.onChange((): void => {
      this.renderEventCards();
      this.renderStats();
    });
  }

  /**
   * Додавання запису до консольного логу
   */
  public addLog(type: LogType, message: string): void {
    this.logs.push({ timestamp: new Date(), type, message });
  }

  /**
   * Головний метод рендерингу
   */
  public render(): void {
    const app: HTMLElement | null = document.getElementById('app');
    if (!app) return;

    app.innerHTML = `
      <header class="app-header">
        <h1>📅 Event Manager</h1>
        <p>Типобезпечний менеджер подій — TypeScript advanced features</p>
      </header>

      <section class="stats-bar" id="stats-bar"></section>

      <section class="toolbar" id="toolbar">
        <div class="toolbar__search">
          <span class="toolbar__search-icon">🔍</span>
          <input type="text" id="search-input" placeholder="Пошук подій..." />
        </div>
        <select id="filter-type">
          <option value="all">Усі типи</option>
          <option value="${ET.Meeting}">👥 Зустрічі</option>
          <option value="${ET.Task}">📋 Завдання</option>
          <option value="${ET.Reminder}">🔔 Нагадування</option>
        </select>
        <select id="filter-status">
          <option value="all">Усі статуси</option>
          <option value="${ES.Scheduled}">Заплановано</option>
          <option value="${ES.InProgress}">В процесі</option>
          <option value="${ES.Completed}">Завершено</option>
          <option value="${ES.Cancelled}">Скасовано</option>
        </select>
        <button class="btn btn--primary" id="btn-add-event">＋ Додати подію</button>
      </section>

      <section class="event-grid" id="event-grid"></section>

      <section class="console-section">
        <h2 class="console-section__title">
          🖥️ Демонстраційна консоль
          <span>TypeScript Features</span>
        </h2>
        <div class="console-log" id="console-log"></div>
      </section>
    `;

    this.renderStats();
    this.renderEventCards();
    this.renderConsoleLog();
    this.attachEventHandlers();
  }

  /**
   * Рендеринг статистики
   */
  private renderStats(): void {
    const statsBar: HTMLElement | null = document.getElementById('stats-bar');
    if (!statsBar) return;

    const statusStats: Record<EventStatus, number> = this.manager.getStatsByStatus();
    const typeStats: Record<EventType, number> = this.manager.getStatsByType();

    statsBar.innerHTML = `
      <div class="stat-card stat-card--total">
        <span class="stat-card__value">${this.manager.getEventCount()}</span>
        <span class="stat-card__label">Усього подій</span>
      </div>
      <div class="stat-card stat-card--meeting">
        <span class="stat-card__value">${typeStats[ET.Meeting]}</span>
        <span class="stat-card__label">👥 Зустрічі</span>
      </div>
      <div class="stat-card stat-card--task">
        <span class="stat-card__value">${typeStats[ET.Task]}</span>
        <span class="stat-card__label">📋 Завдання</span>
      </div>
      <div class="stat-card stat-card--reminder">
        <span class="stat-card__value">${typeStats[ET.Reminder]}</span>
        <span class="stat-card__label">🔔 Нагадування</span>
      </div>
      <div class="stat-card stat-card--scheduled">
        <span class="stat-card__value">${statusStats[ES.Scheduled]}</span>
        <span class="stat-card__label">Заплановано</span>
      </div>
      <div class="stat-card stat-card--progress">
        <span class="stat-card__value">${statusStats[ES.InProgress]}</span>
        <span class="stat-card__label">В процесі</span>
      </div>
      <div class="stat-card stat-card--done">
        <span class="stat-card__value">${statusStats[ES.Completed]}</span>
        <span class="stat-card__label">Завершено</span>
      </div>
      <div class="stat-card stat-card--cancelled">
        <span class="stat-card__value">${statusStats[ES.Cancelled]}</span>
        <span class="stat-card__label">Скасовано</span>
      </div>
    `;
  }

  /**
   * Рендеринг карток подій
   */
  private renderEventCards(): void {
    const grid: HTMLElement | null = document.getElementById('event-grid');
    if (!grid) return;

    let events: AppEvent[] = [...this.manager.getAllEvents()];

    // Фільтрація за типом
    if (this.currentFilter !== 'all') {
      events = events.filter((e: AppEvent): boolean => e.type === this.currentFilter);
    }

    // Фільтрація за статусом
    if (this.currentStatusFilter !== 'all') {
      events = events.filter((e: AppEvent): boolean => e.status === this.currentStatusFilter);
    }

    // Фільтрація за пошуком
    if (this.searchQuery.trim() !== '') {
      const query: string = this.searchQuery.toLowerCase();
      events = events.filter((e: AppEvent): boolean =>
        e.title.toLowerCase().includes(query) ||
        e.description.toLowerCase().includes(query),
      );
    }

    if (events.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📭</div>
          <p class="empty-state__text">Подій не знайдено</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = events.map((event: AppEvent, index: number): string => {
      const typeIcon: string = EVENT_TYPE_ICONS[event.type];
      const typeLabel: string = EVENT_TYPE_LABELS[event.type];
      const statusLabel: string = EVENT_STATUS_LABELS[event.status];
      const priorityLabel: string = EVENT_PRIORITY_LABELS[event.priority];
      const dateStr: string = event.startDate.toLocaleDateString('uk-UA', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      // Спеціалізовані поля через type guards
      let specialFields: string = '';

      if (isMeetingEvent(event)) {
        const meetingEvent: MeetingEvent = event;
        specialFields = `
          <div class="event-card__special">
            <div class="event-card__field">
              <span class="event-card__field-label">👥 Учасники:</span>
              <span class="event-card__field-value">${meetingEvent.participants.join(', ')}</span>
            </div>
            <div class="event-card__field">
              <span class="event-card__field-label">📍 Місце:</span>
              <span class="event-card__field-value">${meetingEvent.location}${meetingEvent.isOnline ? ' (онлайн)' : ''}</span>
            </div>
            ${meetingEvent.meetingLink ? `
              <div class="event-card__field">
                <span class="event-card__field-label">🔗 Посилання:</span>
                <span class="event-card__field-value event-card__link">${meetingEvent.meetingLink}</span>
              </div>
            ` : ''}
          </div>
        `;
      } else if (isTaskEvent(event)) {
        const taskEvent: TaskEvent = event;
        specialFields = `
          <div class="event-card__special">
            <div class="event-card__field">
              <span class="event-card__field-label">👤 Виконавець:</span>
              <span class="event-card__field-value">${taskEvent.assignee}</span>
            </div>
            <div class="event-card__field">
              <span class="event-card__field-label">⏰ Дедлайн:</span>
              <span class="event-card__field-value">${taskEvent.deadline.toLocaleDateString('uk-UA')}</span>
            </div>
            <div class="event-card__progress">
              <div class="event-card__progress-bar">
                <div class="event-card__progress-fill" style="width: ${taskEvent.completionPercent}%"></div>
              </div>
              <span class="event-card__progress-text">${taskEvent.completionPercent}%</span>
            </div>
          </div>
        `;
      } else if (isReminderEvent(event)) {
        const reminderEvent: ReminderEvent = event;
        specialFields = `
          <div class="event-card__special">
            <div class="event-card__field">
              <span class="event-card__field-label">⏰ Нагадати:</span>
              <span class="event-card__field-value">${reminderEvent.reminderTime.toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="event-card__field">
              <span class="event-card__field-label">🔄 Повторення:</span>
              <span class="event-card__field-value">${reminderEvent.isRecurring ? (reminderEvent.recurringInterval === 'daily' ? 'Щоденно' : reminderEvent.recurringInterval === 'weekly' ? 'Щотижнево' : 'Щомісячно') : 'Одноразово'}</span>
            </div>
          </div>
        `;
      }

      return `
        <div class="event-card event-card--${event.priority} event-card--type-${event.type}" style="animation-delay: ${index * 0.05}s">
          <div class="event-card__header">
            <div class="event-card__type-badge">${typeIcon} ${typeLabel}</div>
            <div class="event-card__actions">
              <button class="btn--icon" data-action="delete" data-id="${event.id}" title="Видалити">🗑️</button>
            </div>
          </div>
          <h3 class="event-card__title">${event.title}</h3>
          <p class="event-card__description">${event.description}</p>
          ${specialFields}
          <div class="event-card__meta">
            <span class="badge badge--${event.status}">${statusLabel}</span>
            <span class="badge badge--${event.priority}">${priorityLabel}</span>
            <span class="event-card__date">📅 ${dateStr}</span>
          </div>
        </div>
      `;
    }).join('');

    // Обробники кнопок видалення
    grid.querySelectorAll('[data-action="delete"]').forEach((btn: Element): void => {
      btn.addEventListener('click', (e: Event): void => {
        const target = e.currentTarget as HTMLElement;
        const id: string | undefined = target.dataset['id'];
        if (id) {
          const result: OperationResult<AppEvent> = this.manager.deleteEvent(id);
          if (result.success) {
            this.showToast(`Видалено: "${result.data.title}"`, 'success');
          } else {
            this.showToast(result.error, 'error');
          }
        }
      });
    });
  }

  /**
   * Рендеринг консольного логу
   */
  public renderConsoleLog(): void {
    const consoleEl: HTMLElement | null = document.getElementById('console-log');
    if (!consoleEl) return;

    consoleEl.innerHTML = this.logs.map((entry: LogEntry): string => {
      const time: string = entry.timestamp.toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      return `
        <div class="console-log__entry">
          <span class="console-log__timestamp">${time}</span>
          <span class="console-log__type console-log__type--${entry.type}">${entry.type}</span>
          <span class="console-log__message">${entry.message}</span>
        </div>
      `;
    }).join('');

    consoleEl.scrollTop = consoleEl.scrollHeight;
  }

  /**
   * Прив'язка обробників подій
   */
  private attachEventHandlers(): void {
    // Пошук
    const searchInput: HTMLInputElement | null = document.getElementById('search-input') as HTMLInputElement | null;
    if (searchInput) {
      searchInput.addEventListener('input', (): void => {
        this.searchQuery = searchInput.value;
        this.renderEventCards();
      });
    }

    // Фільтр за типом
    const typeSelect: HTMLSelectElement | null = document.getElementById('filter-type') as HTMLSelectElement | null;
    if (typeSelect) {
      typeSelect.addEventListener('change', (): void => {
        this.currentFilter = typeSelect.value as EventType | 'all';
        this.renderEventCards();
      });
    }

    // Фільтр за статусом
    const statusSelect: HTMLSelectElement | null = document.getElementById('filter-status') as HTMLSelectElement | null;
    if (statusSelect) {
      statusSelect.addEventListener('change', (): void => {
        this.currentStatusFilter = statusSelect.value as EventStatus | 'all';
        this.renderEventCards();
      });
    }

    // Кнопка додавання
    const addBtn: HTMLElement | null = document.getElementById('btn-add-event');
    if (addBtn) {
      addBtn.addEventListener('click', (): void => {
        this.showAddEventModal();
      });
    }
  }

  /**
   * Модальне вікно додавання події
   */
  private showAddEventModal(): void {
    const overlay: HTMLDivElement = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal">
        <h2 class="modal__title">Створити нову подію</h2>
        <form class="modal__form" id="add-event-form">
          <div class="form-group">
            <label for="event-type">Тип події</label>
            <select id="event-type" required>
              <option value="${ET.Meeting}">👥 Зустріч</option>
              <option value="${ET.Task}">📋 Завдання</option>
              <option value="${ET.Reminder}">🔔 Нагадування</option>
            </select>
          </div>
          <div class="form-group">
            <label for="event-title">Назва</label>
            <input type="text" id="event-title" placeholder="Назва події" required />
          </div>
          <div class="form-group">
            <label for="event-description">Опис</label>
            <textarea id="event-description" placeholder="Опис події" required></textarea>
          </div>
          <div class="form-group">
            <label for="event-priority">Пріоритет</label>
            <select id="event-priority" required>
              <option value="${EP.Low}">Низький</option>
              <option value="${EP.Medium}" selected>Середній</option>
              <option value="${EP.High}">Високий</option>
              <option value="${EP.Critical}">Критичний</option>
            </select>
          </div>
          <div class="form-group">
            <label for="event-start-date">Дата початку</label>
            <input type="datetime-local" id="event-start-date" required />
          </div>

          <!-- Динамічні поля на основі типу -->
          <div id="dynamic-fields"></div>

          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" id="btn-cancel-modal">Скасувати</button>
            <button type="submit" class="btn btn--primary">Створити</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
    requestAnimationFrame((): void => {
      overlay.classList.add('active');
    });

    // Динамічні поля на основі типу
    const typeSelect: HTMLSelectElement = overlay.querySelector('#event-type') as HTMLSelectElement;
    const dynamicFields: HTMLElement = overlay.querySelector('#dynamic-fields') as HTMLElement;

    const updateDynamicFields = (): void => {
      const type: string = typeSelect.value;

      if (type === ET.Meeting) {
        dynamicFields.innerHTML = `
          <div class="form-group">
            <label for="event-participants">Учасники (через кому)</label>
            <input type="text" id="event-participants" placeholder="Іван, Марія, Олександр" required />
          </div>
          <div class="form-group">
            <label for="event-location">Місце</label>
            <input type="text" id="event-location" placeholder="Конференц-зал A" required />
          </div>
          <div class="form-group">
            <label for="event-is-online">
              <input type="checkbox" id="event-is-online" /> Онлайн-зустріч
            </label>
          </div>
        `;
      } else if (type === ET.Task) {
        dynamicFields.innerHTML = `
          <div class="form-group">
            <label for="event-assignee">Виконавець</label>
            <input type="text" id="event-assignee" placeholder="Ім'я виконавця" required />
          </div>
          <div class="form-group">
            <label for="event-deadline">Дедлайн</label>
            <input type="datetime-local" id="event-deadline" required />
          </div>
        `;
      } else if (type === ET.Reminder) {
        dynamicFields.innerHTML = `
          <div class="form-group">
            <label for="event-reminder-time">Час нагадування</label>
            <input type="datetime-local" id="event-reminder-time" required />
          </div>
          <div class="form-group">
            <label for="event-is-recurring">
              <input type="checkbox" id="event-is-recurring" /> Повторюване
            </label>
          </div>
          <div class="form-group" id="recurring-interval-group" style="display:none">
            <label for="event-recurring-interval">Інтервал</label>
            <select id="event-recurring-interval">
              <option value="daily">Щоденно</option>
              <option value="weekly">Щотижнево</option>
              <option value="monthly">Щомісячно</option>
            </select>
          </div>
        `;

        // Показати/сховати інтервал
        const recurringCheckbox: HTMLInputElement | null = overlay.querySelector('#event-is-recurring') as HTMLInputElement | null;
        const intervalGroup: HTMLElement | null = overlay.querySelector('#recurring-interval-group');
        if (recurringCheckbox && intervalGroup) {
          recurringCheckbox.addEventListener('change', (): void => {
            intervalGroup.style.display = recurringCheckbox.checked ? 'flex' : 'none';
          });
        }
      }
    };

    typeSelect.addEventListener('change', updateDynamicFields);
    updateDynamicFields();

    // Закриття
    const cancelBtn: HTMLElement | null = overlay.querySelector('#btn-cancel-modal');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', (): void => {
        overlay.classList.remove('active');
        setTimeout((): void => overlay.remove(), 300);
      });
    }

    overlay.addEventListener('click', (e: MouseEvent): void => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        setTimeout((): void => overlay.remove(), 300);
      }
    });

    // Форма
    const form: HTMLFormElement | null = overlay.querySelector('#add-event-form') as HTMLFormElement | null;
    if (form) {
      form.addEventListener('submit', (e: SubmitEvent): void => {
        e.preventDefault();

        const type: string = (overlay.querySelector('#event-type') as HTMLSelectElement).value;
        const title: string = (overlay.querySelector('#event-title') as HTMLInputElement).value;
        const description: string = (overlay.querySelector('#event-description') as HTMLTextAreaElement).value;
        const priority: string = (overlay.querySelector('#event-priority') as HTMLSelectElement).value;
        const startDateStr: string = (overlay.querySelector('#event-start-date') as HTMLInputElement).value;

        if (!title.trim() || !description.trim() || !startDateStr) {
          this.showToast('Заповніть усі обов\'язкові поля', 'error');
          return;
        }

        let input: CreateEventInput;

        if (type === ET.Meeting) {
          const participantsStr: string = (overlay.querySelector('#event-participants') as HTMLInputElement).value;
          const location: string = (overlay.querySelector('#event-location') as HTMLInputElement).value;
          const isOnline: boolean = (overlay.querySelector('#event-is-online') as HTMLInputElement).checked;

          input = {
            type: ET.Meeting,
            title,
            description,
            status: ES.Scheduled,
            priority: priority as EventPriority,
            startDate: new Date(startDateStr),
            participants: participantsStr.split(',').map((p: string): string => p.trim()),
            location,
            isOnline,
          };
        } else if (type === ET.Task) {
          const assignee: string = (overlay.querySelector('#event-assignee') as HTMLInputElement).value;
          const deadlineStr: string = (overlay.querySelector('#event-deadline') as HTMLInputElement).value;

          input = {
            type: ET.Task,
            title,
            description,
            status: ES.Scheduled,
            priority: priority as EventPriority,
            startDate: new Date(startDateStr),
            assignee,
            deadline: new Date(deadlineStr),
            completionPercent: 0,
          };
        } else {
          const reminderTimeStr: string = (overlay.querySelector('#event-reminder-time') as HTMLInputElement).value;
          const isRecurring: boolean = (overlay.querySelector('#event-is-recurring') as HTMLInputElement).checked;
          const recurringInterval = isRecurring
            ? (overlay.querySelector('#event-recurring-interval') as HTMLSelectElement).value as 'daily' | 'weekly' | 'monthly'
            : undefined;

          input = {
            type: ET.Reminder,
            title,
            description,
            status: ES.Scheduled,
            priority: priority as EventPriority,
            startDate: new Date(startDateStr),
            reminderTime: new Date(reminderTimeStr),
            isRecurring,
            recurringInterval,
          };
        }

        const result: OperationResult<AppEvent> = this.manager.addEvent(input);
        if (result.success) {
          this.showToast(`Створено: "${result.data.title}"`, 'success');
          overlay.classList.remove('active');
          setTimeout((): void => overlay.remove(), 300);
        } else {
          this.showToast(result.error, 'error');
        }
      });
    }
  }

  /**
   * Toast-повідомлення
   */
  private showToast(message: string, type: 'success' | 'error' | 'info'): void {
    const container: HTMLElement | null = document.getElementById('toast-container');
    if (!container) return;

    const icons: Record<string, string> = {
      success: '✅',
      error: '❌',
      info: 'ℹ️',
    };

    const toast: HTMLDivElement = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout((): void => toast.remove(), 3200);
  }
}
