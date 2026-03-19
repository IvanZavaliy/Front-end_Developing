import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Course } from '../models/course.model';

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private courses: Course[] = [
    { id: 1, title: 'Angular Fundamentals', category: 'Frontend', duration: '8 hours' },
    { id: 2, title: 'RxJS Mastery', category: 'Reactive Programming', duration: '6 hours' },
    { id: 3, title: 'TypeScript Deep Dive', category: 'Language', duration: '10 hours' },
    { id: 4, title: 'Node.js Backend Development', category: 'Backend', duration: '12 hours' },
    { id: 5, title: 'CSS Grid & Flexbox', category: 'Frontend', duration: '4 hours' },
    { id: 6, title: 'Docker & Kubernetes', category: 'DevOps', duration: '14 hours' },
    { id: 7, title: 'Python Machine Learning', category: 'Data Science', duration: '16 hours' },
    { id: 8, title: 'React with Redux', category: 'Frontend', duration: '9 hours' },
  ];

  getAll(): Observable<Course[]> {
    return of(this.courses);
  }

  search(term: string): Observable<Course[]> {
    if (!term || term.trim() === '') {
      return this.getAll();
    }

    const lowerTerm = term.toLowerCase().trim();
    const filtered = this.courses.filter((course) =>
      course.title.toLowerCase().includes(lowerTerm)
    );

    return of(filtered);
  }
}
