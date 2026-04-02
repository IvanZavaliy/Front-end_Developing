import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';

import { Course } from '../../models/course.model';
import { CourseService } from '../../services/course.service';

@Component({
  selector: 'app-courses-manager-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './courses-manager-page.html',
  styleUrl: './courses-manager-page.css',
})
export class CoursesManagerPage {
  courses$: Observable<Course[]>;
  courseForm: FormGroup;

  constructor(
    private courseService: CourseService,
    private fb: FormBuilder,
  ) {
    this.courses$ = this.courseService.courses$;

    this.courseForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(2)]],
      category: ['', [Validators.required]],
      duration: ['', [Validators.required]],
    });
  }

  onAdd(): void {
    if (this.courseForm.invalid) return;

    const { title, category, duration } = this.courseForm.value;
    this.courseService.addCourse({ title, category, duration });
    this.courseForm.reset();
  }

  onRemove(id: number): void {
    this.courseService.removeCourse(id);
  }
}
