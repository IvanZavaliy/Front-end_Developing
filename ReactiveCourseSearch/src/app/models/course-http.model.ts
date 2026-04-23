/**
 * Typed model for courses returned by the HTTP API (json-server).
 * `duration` is a number (hours) — unlike the existing in-memory
 * Course model where it is a string.
 */
export interface CourseHttp {
  id: number;
  title: string;
  category: string;
  duration: number;
}
