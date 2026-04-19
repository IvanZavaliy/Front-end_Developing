import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import {
  combineLatest,
  startWith,
  debounceTime,
  distinctUntilChanged,
  switchMap,
  map,
} from 'rxjs';

import { Course } from '../../models/course.model';
import { CourseService } from '../../services/course.service';

@Component({
  selector: 'app-courses-filter-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './courses-filter-page.html',
  styleUrl: './courses-filter-page.css',
})
export class CoursesFilterPage implements OnInit {
  /** Form control for title search input */
  searchControl = new FormControl('');

  /** Form control for category select */
  categoryControl = new FormControl('');

  /** Filtered courses, produced by combineLatest */
  filteredCourses$!: Observable<Course[]>;

  /** All distinct categories for the dropdown */
  categories$!: Observable<string[]>;

  constructor(private courseService: CourseService) {}

  ngOnInit(): void {
    // Observable stream of categories derived from the course list
    this.categories$ = this.courseService.courses$.pipe(
      map((courses) => {
        const cats = new Set(courses.map((c) => c.category));
        return Array.from(cats).sort();
      })
    );

    // Separate observable stream for the search text
    const searchTerm$ = this.searchControl.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged()
    );

    // Separate observable stream for the selected category
    const selectedCategory$ = this.categoryControl.valueChanges.pipe(
      startWith('')
    );

    // Combine both filter streams with the course data using combineLatest
    this.filteredCourses$ = combineLatest([
      this.courseService.courses$,
      searchTerm$,
      selectedCategory$,
    ]).pipe(
      map(([courses, searchTerm, category]) => {
        let result = courses;

        // Filter by title
        const term = (searchTerm ?? '').toLowerCase().trim();
        if (term) {
          result = result.filter((c) =>
            c.title.toLowerCase().includes(term)
          );
        }

        // Filter by category
        const cat = (category ?? '').trim();
        if (cat) {
          result = result.filter((c) => c.category === cat);
        }

        return result;
      })
    );
  }
}
