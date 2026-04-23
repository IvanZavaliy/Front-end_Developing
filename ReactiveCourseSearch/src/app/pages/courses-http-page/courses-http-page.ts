import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map, startWith } from 'rxjs/operators';

import { CourseHttp } from '../../models/course-http.model';
import { CourseHttpService } from '../../services/course-http.service';

/** Single state object that the template subscribes to via `async` */
export interface CoursesState {
  courses: CourseHttp[];
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-courses-http-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './courses-http-page.html',
  styleUrl: './courses-http-page.css',
})
export class CoursesHttpPage implements OnInit {
  /** Single observable that drives all three UI states (loading → success | error) */
  state$!: Observable<CoursesState>;

  private isBrowser: boolean;

  constructor(
    private courseHttpService: CourseHttpService,
    @Inject(PLATFORM_ID) platformId: Object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    this.loadCourses();
  }

  /**
   * Build the state$ observable.
   * It immediately emits a "loading" state, then either the
   * successful result or an error state.
   */
  loadCourses(): void {
    if (!this.isBrowser) {
      // During SSR skip the HTTP call entirely
      this.state$ = of({ courses: [], loading: true, error: null });
      return;
    }

    this.state$ = this.courseHttpService.getCourses().pipe(
      map((courses): CoursesState => ({
        courses,
        loading: false,
        error: null,
      })),
      catchError((err): Observable<CoursesState> => {
        console.error('HTTP error:', err);
        return of({
          courses: [],
          loading: false,
          error: 'Не вдалося завантажити курси. Переконайтесь, що json-server запущено (порт 3000).',
        });
      }),
      startWith<CoursesState>({
        courses: [],
        loading: true,
        error: null,
      }),
    );
  }
}
