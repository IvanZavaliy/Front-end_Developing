// ============================================================
// EventManager — клас для керування подіями
// Підтримує CRUD, фільтрацію, generic-методи, типізований словник
// ============================================================

import type {
  AppEvent,
  CreateEventInput,
  UpdateEventInput,
  OperationResult,
  EventFilterOptions,
  EventMap,
  EventType,
  EventStatus,
  EventPriority,
  ExtractEventByType,
  EventSummary,
} from '../models/event.model';
import {
  EventType as ET,
  EventStatus as ES,
} from '../models/event.model';
import { findById, filterItems, generateEventId } from '../utils/generic-utils';
import { isAppEvent } from '../guards/event.guards';

/**
 * Тип callback-функції для підписки на зміни
 */
type ChangeListener = (events: ReadonlyArray<AppEvent>) => void;

/**
 * Клас EventManager — сервіс для CRUD операцій над подіями.
 * Реалізує типобезпечне управління подіями з generics,
 * discriminated union, mapped types та обробкою помилок.
 */
export class EventManager {
  private events: AppEvent[] = [];
  private listeners: ChangeListener[] = [];

  constructor(initialEvents: AppEvent[] = []) {
    this.events = [...initialEvents];
  }

  // ============================================================
  // Підписка на зміни
  // ============================================================

  /**
   * Підписка на зміни у списку подій.
   * Повертає функцію відписки.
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
    const snapshot: ReadonlyArray<AppEvent> = [...this.events];
    this.listeners.forEach((listener: ChangeListener): void => listener(snapshot));
  }

  // ============================================================
  // CRUD операції
  // ============================================================

  /**
   * Отримання всіх подій
   */
  public getAllEvents(): ReadonlyArray<AppEvent> {
    return [...this.events];
  }

  /**
   * Отримання події за id (використовує generic findById)
   */
  public getEventById(id: string): AppEvent | undefined {
    return findById<AppEvent>(this.events, id);
  }

  /**
   * Додавання нової події.
   * Поля id та createdAt генеруються автоматично.
   * Валідація через type guard.
   */
  public addEvent(input: CreateEventInput): OperationResult<AppEvent> {
    const newEvent: AppEvent = {
      ...input,
      id: generateEventId(),
      createdAt: new Date(),
    } as AppEvent;

    // Перевірка type guard — валідація створеної події
    if (!isAppEvent(newEvent)) {
      return { success: false, error: 'Створений об\'єкт не є валідною подією. Перевірте введені дані.' };
    }

    this.events.push(newEvent);
    this.notifyListeners();
    return { success: true, data: newEvent };
  }

  /**
   * Оновлення події за id.
   * Використовує UpdateEventInput (Pick + Partial + Omit).
   * Обробка помилки: спроба оновити неіснуючу подію.
   */
  public updateEvent(input: UpdateEventInput): OperationResult<AppEvent> {
    const index: number = this.events.findIndex((e: AppEvent): boolean => e.id === input.id);

    if (index === -1) {
      return {
        success: false,
        error: `Подію з id "${input.id}" не знайдено. Неможливо оновити неіснуючу подію.`,
      };
    }

    const existingEvent: AppEvent = this.events[index];
    const updatedEvent: AppEvent = {
      ...existingEvent,
      ...input,
      id: existingEvent.id,           // id не можна змінити
      type: existingEvent.type,       // type не можна змінити
      createdAt: existingEvent.createdAt, // createdAt не можна змінити
    } as AppEvent;

    // Автоматичне встановлення endDate при зміні статусу на Completed
    if (input.status === ES.Completed && !existingEvent.endDate) {
      updatedEvent.endDate = new Date();
    }

    // Видалення endDate при відкатті статусу з Completed
    if (input.status !== undefined && input.status !== ES.Completed) {
      updatedEvent.endDate = undefined;
    }

    this.events[index] = updatedEvent;
    this.notifyListeners();
    return { success: true, data: updatedEvent };
  }

  /**
   * Видалення події за id.
   * Обробка помилки: спроба видалити неіснуючу подію.
   */
  public deleteEvent(id: string): OperationResult<AppEvent> {
    const index: number = this.events.findIndex((e: AppEvent): boolean => e.id === id);

    if (index === -1) {
      return {
        success: false,
        error: `Подію з id "${id}" не знайдено. Неможливо видалити неіснуючу подію.`,
      };
    }

    const [deletedEvent]: AppEvent[] = this.events.splice(index, 1);
    this.notifyListeners();
    return { success: true, data: deletedEvent };
  }

  // ============================================================
  // Generic-метод для отримання подій за типом
  // ============================================================

  /**
   * Generic-метод для отримання подій конкретного типу.
   * Використовує conditional type ExtractEventByType<T>.
   *
   * @template T - тип події (EventType)
   * @param eventType - значення EventType
   * @returns масив подій відповідного типу
   */
  public getEventsByType<T extends EventType>(eventType: T): ExtractEventByType<T>[] {
    return this.events.filter(
      (event: AppEvent): event is ExtractEventByType<T> => event.type === eventType,
    );
  }

  // ============================================================
  // Фільтрація подій
  // ============================================================

  /**
   * Фільтрація подій за довільною умовою (предикатом)
   */
  public filterEvents(predicate: (event: AppEvent) => boolean): AppEvent[] {
    return filterItems<AppEvent>(this.events, predicate);
  }

  /**
   * Фільтрація подій з комбінованими опціями
   */
  public filterByOptions(options: EventFilterOptions): AppEvent[] {
    return filterItems<AppEvent>(this.events, (event: AppEvent): boolean => {
      if (options.type !== undefined && event.type !== options.type) {
        return false;
      }
      if (options.status !== undefined && event.status !== options.status) {
        return false;
      }
      if (options.priority !== undefined && event.priority !== options.priority) {
        return false;
      }
      if (options.searchQuery !== undefined && options.searchQuery.trim() !== '') {
        const query: string = options.searchQuery.toLowerCase();
        const matchesTitle: boolean = event.title.toLowerCase().includes(query);
        const matchesDescription: boolean = event.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDescription) {
          return false;
        }
      }
      if (options.dateFrom !== undefined && event.startDate < options.dateFrom) {
        return false;
      }
      if (options.dateTo !== undefined && event.startDate > options.dateTo) {
        return false;
      }
      return true;
    });
  }

  /**
   * Отримання подій за статусом
   */
  public getEventsByStatus(status: EventStatus): AppEvent[] {
    return filterItems<AppEvent>(this.events, (event: AppEvent): boolean => event.status === status);
  }

  /**
   * Отримання подій за пріоритетом
   */
  public getEventsByPriority(priority: EventPriority): AppEvent[] {
    return filterItems<AppEvent>(this.events, (event: AppEvent): boolean => event.priority === priority);
  }

  // ============================================================
  // Типізований словник подій (EventMap)
  // ============================================================

  /**
   * Отримання подій, згрупованих за типом — типізований словник EventMap.
   * Mapped type: { [K in EventType]: ExtractEventByType<K>[] }
   */
  public getEventMap(): EventMap {
    const map: EventMap = {
      [ET.Meeting]: [],
      [ET.Task]: [],
      [ET.Reminder]: [],
    };

    this.events.forEach((event: AppEvent): void => {
      switch (event.type) {
        case ET.Meeting:
          map[ET.Meeting].push(event);
          break;
        case ET.Task:
          map[ET.Task].push(event);
          break;
        case ET.Reminder:
          map[ET.Reminder].push(event);
          break;
      }
    });

    return map;
  }

  // ============================================================
  // Статистика
  // ============================================================

  /**
   * Отримання кількості подій
   */
  public getEventCount(): number {
    return this.events.length;
  }

  /**
   * Статистика подій за статусом
   */
  public getStatsByStatus(): Record<EventStatus, number> {
    const stats: Record<EventStatus, number> = {
      [ES.Scheduled]: 0,
      [ES.InProgress]: 0,
      [ES.Completed]: 0,
      [ES.Cancelled]: 0,
    };

    this.events.forEach((event: AppEvent): void => {
      stats[event.status]++;
    });

    return stats;
  }

  /**
   * Статистика подій за типом
   */
  public getStatsByType(): Record<EventType, number> {
    const stats: Record<EventType, number> = {
      [ET.Meeting]: 0,
      [ET.Task]: 0,
      [ET.Reminder]: 0,
    };

    this.events.forEach((event: AppEvent): void => {
      stats[event.type]++;
    });

    return stats;
  }

  /**
   * Отримання зведеної інформації про всі події (EventSummary[])
   */
  public getEventSummaries(): EventSummary[] {
    return this.events.map((event: AppEvent): EventSummary => ({
      id: event.id,
      type: event.type,
      title: event.title,
      status: event.status,
      priority: event.priority,
    }));
  }
}
