import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { Course } from '../models/course.model';

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private initialCourses: Course[] = [
    { id: 1, title: 'Angular Fundamentals', category: 'Frontend', duration: '8 hours' },
    { id: 2, title: 'RxJS Mastery', category: 'Reactive Programming', duration: '6 hours' },
    { id: 3, title: 'TypeScript Deep Dive', category: 'Language', duration: '10 hours' },
    { id: 4, title: 'Node.js Backend Development', category: 'Backend', duration: '12 hours' },
    { id: 5, title: 'CSS Grid & Flexbox', category: 'Frontend', duration: '4 hours' },
    { id: 6, title: 'Docker & Kubernetes', category: 'DevOps', duration: '14 hours' },
    { id: 7, title: 'Python Machine Learning', category: 'Data Science', duration: '16 hours' },
    { id: 8, title: 'React with Redux', category: 'Frontend', duration: '9 hours' },
  ];

  /** BehaviorSubject that holds the current list of courses */
  private coursesSubject = new BehaviorSubject<Course[]>(this.initialCourses);

  /** Observable stream of the course list – consumers subscribe to this */
  courses$: Observable<Course[]> = this.coursesSubject.asObservable();

  /* ─── Existing search-page API (unchanged behaviour) ─── */

  getAll(): Observable<Course[]> {
    return of(this.coursesSubject.getValue());
  }

  search(term: string): Observable<Course[]> {
    const courses = this.coursesSubject.getValue();

    if (!term || term.trim() === '') {
      return of(courses);
    }

    const lowerTerm = term.toLowerCase().trim();
    const filtered = courses.filter((course) =>
      course.title.toLowerCase().includes(lowerTerm)
    );

    return of(filtered);
  }

  /* ─── Manager-page API ─── */

  /** Add a new course. ID is calculated automatically. */
  addCourse(course: Omit<Course, 'id'>): void {
    const current = this.coursesSubject.getValue();
    const maxId = current.length > 0 ? Math.max(...current.map((c) => c.id)) : 0;
    const newCourse: Course = { id: maxId + 1, ...course };
    this.coursesSubject.next([...current, newCourse]);
  }

  /** Remove a course by its id. */
  removeCourse(id: number): void {
    const current = this.coursesSubject.getValue();
    this.coursesSubject.next(current.filter((c) => c.id !== id));
  }
}
