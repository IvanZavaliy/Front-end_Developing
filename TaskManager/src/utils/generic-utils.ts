// ============================================================
// Generic Utility — generic-функція для пошуку за id
// ============================================================

import type { Identifiable } from '../models/task.model';

/**
 * Generic-функція для пошуку елемента за id у масиві.
 * Працює з будь-яким типом, що реалізує Identifiable (має поле id).
 *
 * @template T - тип елемента, що розширює Identifiable
 * @param items - масив елементів
 * @param id - ідентифікатор для пошуку
 * @returns знайдений елемент або undefined
 */
export function findById<T extends Identifiable>(items: ReadonlyArray<T>, id: string): T | undefined {
  return items.find((item: T): boolean => item.id === id);
}

/**
 * Generic-функція для фільтрації масиву за предикатом.
 *
 * @template T - тип елементів масиву
 * @param items - масив елементів
 * @param predicate - функція-фільтр
 * @returns відфільтрований масив
 */
export function filterItems<T>(items: ReadonlyArray<T>, predicate: (item: T) => boolean): T[] {
  return items.filter(predicate);
}

/**
 * Generic-функція для генерації унікального id.
 */
export function generateId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}
