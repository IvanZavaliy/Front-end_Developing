// ============================================================
// main.ts — Точка входу застосунку Event Manager
// Демонстрація: TypeScript — discriminated unions, generics,
// conditional types, mapped types, type guards, utility types
// ============================================================

import './style.css';

import type {
  AppEvent,
  MeetingEvent,
  TaskEvent,
  ReminderEvent,
  EventPriority,
  CreateEventInput,
  UpdateEventInput,
  OperationResult,
  EventMap,
  EventType,
  EventStatus,
  ReadonlyEvent,
  EventSummary,
} from './models/event.model';
import {
  EventType as ET,
  EventStatus as ES,
  EventPriority as EP,
} from './models/event.model';
import { EventManager } from './services/event-manager.service';
import { testEvents } from './data/test-events';
import {
  isAppEvent,
  isMeetingEvent,
  isTaskEvent,
  isReminderEvent,
  isValidEventType,
  isValidEventStatus,
  isValidEventPriority,
} from './guards/event.guards';
import { findById } from './utils/generic-utils';
import { EventManagerUI } from './ui/event-manager-ui';

// ============================================================
// 1. Ініціалізація EventManager з тестовими даними
// ============================================================
const manager: EventManager = new EventManager(testEvents);
const ui: EventManagerUI = new EventManagerUI(manager);

// ============================================================
// 2. Демонстрація операцій (виводяться в консоль UI)
// ============================================================

function runDemonstrations(): void {
  // --- 2.1 Демонстрація Type Guards ---
  ui.addLog('guard', '=== Демонстрація Type Guards ===');

  const validEvent: unknown = testEvents[0];
  ui.addLog('guard', `isAppEvent(testEvents[0]) = ${isAppEvent(validEvent)} ✓`);

  const invalidObj: unknown = { name: 'not an event', value: 42 };
  ui.addLog('guard', `isAppEvent({name: 'not an event'}) = ${isAppEvent(invalidObj)} ✕`);

  // Type guards для конкретних типів подій
  const meetingEvt: unknown = testEvents[0]; // MeetingEvent
  ui.addLog('guard', `isMeetingEvent(testEvents[0]) = ${isMeetingEvent(meetingEvt)} ✓`);

  const taskEvt: unknown = testEvents[4]; // TaskEvent
  ui.addLog('guard', `isTaskEvent(testEvents[4]) = ${isTaskEvent(taskEvt)} ✓`);
  ui.addLog('guard', `isMeetingEvent(testEvents[4]) = ${isMeetingEvent(taskEvt)} ✕`);

  const reminderEvt: unknown = testEvents[8]; // ReminderEvent
  ui.addLog('guard', `isReminderEvent(testEvents[8]) = ${isReminderEvent(reminderEvt)} ✓`);

  // Type guards для окремих полів
  ui.addLog('guard', `isValidEventType('meeting') = ${isValidEventType('meeting')} ✓`);
  ui.addLog('guard', `isValidEventType('invalid') = ${isValidEventType('invalid')} ✕`);
  ui.addLog('guard', `isValidEventStatus('scheduled') = ${isValidEventStatus('scheduled')} ✓`);
  ui.addLog('guard', `isValidEventPriority('critical') = ${isValidEventPriority('critical')} ✓`);
  ui.addLog('guard', `isValidEventPriority('mega') = ${isValidEventPriority('mega')} ✕`);

  // --- 2.2 Демонстрація Generic findById ---
  ui.addLog('generic', '=== Демонстрація Generic findById<T> ===');

  const foundEvent: AppEvent | undefined = findById<AppEvent>(testEvents, 'evt-003');
  if (foundEvent) {
    ui.addLog('generic', `findById('evt-003') → "${foundEvent.title}" [${foundEvent.type}]`);
  }

  const notFound: AppEvent | undefined = findById<AppEvent>(testEvents, 'nonexistent');
  ui.addLog('generic', `findById('nonexistent') → ${notFound === undefined ? 'undefined ✕' : notFound.title}`);

  // --- 2.3 Демонстрація generic getEventsByType<T> ---
  ui.addLog('generic', '=== Демонстрація Generic getEventsByType<T> ===');

  const meetings: MeetingEvent[] = manager.getEventsByType(ET.Meeting);
  ui.addLog('generic', `getEventsByType('meeting') → ${meetings.length} зустрічей: [${meetings.map((m: MeetingEvent): string => `"${m.title}"`).join(', ')}]`);

  const tasks: TaskEvent[] = manager.getEventsByType(ET.Task);
  ui.addLog('generic', `getEventsByType('task') → ${tasks.length} завдань: [${tasks.map((t: TaskEvent): string => `"${t.title}"`).join(', ')}]`);

  const reminders: ReminderEvent[] = manager.getEventsByType(ET.Reminder);
  ui.addLog('generic', `getEventsByType('reminder') → ${reminders.length} нагадувань: [${reminders.map((r: ReminderEvent): string => `"${r.title}"`).join(', ')}]`);

  // --- 2.4 Демонстрація EventMap (типізований словник) ---
  ui.addLog('map', '=== Демонстрація EventMap (Mapped Type) ===');

  const eventMap: EventMap = manager.getEventMap();
  ui.addLog('map', `EventMap['meeting'] → ${eventMap[ET.Meeting].length} подій`);
  ui.addLog('map', `EventMap['task'] → ${eventMap[ET.Task].length} подій`);
  ui.addLog('map', `EventMap['reminder'] → ${eventMap[ET.Reminder].length} подій`);

  // --- 2.5 Демонстрація додавання події ---
  ui.addLog('add', '=== Демонстрація додавання нової події ===');

  const newMeetingInput: CreateEventInput = {
    type: ET.Meeting,
    title: 'Планування наступного кварталу',
    description: 'Стратегічне планування цілей та задач на наступний квартал.',
    status: ES.Scheduled,
    priority: EP.High as EventPriority,
    startDate: new Date('2026-05-01T10:00:00'),
    endDate: new Date('2026-05-01T12:00:00'),
    participants: ['CEO', 'CTO', 'VP Engineering', 'Product Lead'],
    location: 'Конференц-зал B',
    isOnline: false,
  };

  const addResult: OperationResult<AppEvent> = manager.addEvent(newMeetingInput);
  if (addResult.success) {
    ui.addLog('add', `Успішно додано: "${addResult.data.title}" [id: ${addResult.data.id}]`);
  }

  // --- 2.6 Демонстрація оновлення події ---
  ui.addLog('update', '=== Демонстрація оновлення події ===');

  const updateInput: UpdateEventInput = {
    id: 'evt-005',
    status: ES.Completed,
    priority: EP.Critical,
  };

  const updateResult: OperationResult<AppEvent> = manager.updateEvent(updateInput);
  if (updateResult.success) {
    ui.addLog('update', `Оновлено подію "${updateResult.data.title}": статус → ${updateResult.data.status}, пріоритет → ${updateResult.data.priority}`);
    if (updateResult.data.endDate) {
      ui.addLog('update', `Автоматично встановлено endDate: ${updateResult.data.endDate.toLocaleDateString('uk-UA')}`);
    }
  }

  // --- 2.7 Демонстрація помилки оновлення неіснуючої події ---
  ui.addLog('error', '=== Спроба оновити неіснуючу подію ===');

  const errorUpdate: OperationResult<AppEvent> = manager.updateEvent({
    id: 'evt-999',
    title: 'Неіснуюча подія',
  });
  if (!errorUpdate.success) {
    ui.addLog('error', `Помилка: ${errorUpdate.error}`);
  }

  // --- 2.8 Демонстрація видалення події ---
  ui.addLog('delete', '=== Демонстрація видалення події ===');

  const deleteResult: OperationResult<AppEvent> = manager.deleteEvent('evt-004');
  if (deleteResult.success) {
    ui.addLog('delete', `Видалено подію: "${deleteResult.data.title}" [id: ${deleteResult.data.id}]`);
  }

  // --- 2.9 Демонстрація помилки видалення неіснуючої події ---
  ui.addLog('error', '=== Спроба видалити неіснуючу подію ===');

  const errorDelete: OperationResult<AppEvent> = manager.deleteEvent('evt-999');
  if (!errorDelete.success) {
    ui.addLog('error', `Помилка: ${errorDelete.error}`);
  }

  // --- 2.10 Демонстрація фільтрації подій ---
  ui.addLog('filter', '=== Демонстрація фільтрації подій ===');

  const scheduledEvents: AppEvent[] = manager.getEventsByStatus(ES.Scheduled);
  ui.addLog('filter', `Заплановані події: ${scheduledEvents.length} шт. → [${scheduledEvents.map((e: AppEvent): string => `"${e.title}"`).join(', ')}]`);

  const highPriorityEvents: AppEvent[] = manager.getEventsByPriority(EP.High);
  ui.addLog('filter', `Високий пріоритет: ${highPriorityEvents.length} шт. → [${highPriorityEvents.map((e: AppEvent): string => `"${e.title}"`).join(', ')}]`);

  // Комбінований фільтр
  const combinedFilter: AppEvent[] = manager.filterByOptions({
    type: ET.Task,
    status: ES.Scheduled,
  });
  ui.addLog('filter', `Фільтр (Task + Scheduled): ${combinedFilter.length} шт. → [${combinedFilter.map((e: AppEvent): string => `"${e.title}"`).join(', ')}]`);

  // Фільтрація за предикатом
  const urgentEvents: AppEvent[] = manager.filterEvents(
    (event: AppEvent): boolean => event.priority === EP.Critical && event.status !== ES.Completed,
  );
  ui.addLog('filter', `Критичні невиконані: ${urgentEvents.length} шт. → [${urgentEvents.map((e: AppEvent): string => `"${e.title}"`).join(', ')}]`);

  // --- 2.11 Демонстрація Readonly та EventSummary ---
  ui.addLog('info', '=== Демонстрація Readonly та EventSummary ===');

  const readonlyEvent: ReadonlyEvent = testEvents[0] as ReadonlyEvent;
  ui.addLog('info', `ReadonlyEvent: "${readonlyEvent.title}" — всі поля тільки для читання`);

  const summaries: EventSummary[] = manager.getEventSummaries();
  ui.addLog('info', `EventSummary[]: ${summaries.length} зведень (id, type, title, status, priority)`);
  ui.addLog('info', `Перше зведення: id="${summaries[0].id}", type="${summaries[0].type}", title="${summaries[0].title}"`);

  // --- 2.12 Статистика ---
  ui.addLog('info', '=== Статистика подій ===');

  const statusStats: Record<EventStatus, number> = manager.getStatsByStatus();
  ui.addLog('info', `Усього: ${manager.getEventCount()} | Заплановано: ${statusStats[ES.Scheduled]} | В процесі: ${statusStats[ES.InProgress]} | Завершено: ${statusStats[ES.Completed]} | Скасовано: ${statusStats[ES.Cancelled]}`);

  const typeStats: Record<EventType, number> = manager.getStatsByType();
  ui.addLog('info', `За типом: Зустрічей: ${typeStats[ET.Meeting]} | Завдань: ${typeStats[ET.Task]} | Нагадувань: ${typeStats[ET.Reminder]}`);
}

// ============================================================
// 3. Запуск
// ============================================================
runDemonstrations();
ui.render();
