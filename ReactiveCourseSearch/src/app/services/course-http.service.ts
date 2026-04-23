import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CourseHttp } from '../models/course-http.model';

@Injectable({
  providedIn: 'root',
})
export class CourseHttpService {
  private readonly apiUrl = 'http://localhost:3000/courses';

  constructor(private http: HttpClient) {}

  /** Fetch all courses from the mock API */
  getCourses(): Observable<CourseHttp[]> {
    return this.http.get<CourseHttp[]>(this.apiUrl);
  }
}
