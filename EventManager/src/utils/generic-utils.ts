// ============================================================
// Generic Utilities — generic-функції з constraints
// ============================================================

import type { Identifiable } from '../models/event.model';

/**
 * Generic-функція для пошуку елемента за id у масиві.
 * Працює з будь-яким типом, що реалізує Identifiable (має поле id).
 *
 * @template T - тип елемента, що розширює Identifiable (generic constraint)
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
 * Generic-функція для групування масиву за ключем.
 *
 * @template T - тип елементів масиву
 * @template K - тип ключа (string union)
 * @param items - масив елементів
 * @param keyFn - функція для отримання ключа
 * @returns Record<K, T[]>
 */
export function groupBy<T, K extends string>(
  items: ReadonlyArray<T>,
  keyFn: (item: T) => K,
): Record<K, T[]> {
  const result = {} as Record<K, T[]>;

  items.forEach((item: T): void => {
    const key: K = keyFn(item);
    if (!result[key]) {
      result[key] = [];
    }
    result[key].push(item);
  });

  return result;
}

/**
 * Генерація унікального id для подій.
 */
export function generateEventId(): string {
  return `evt-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}
