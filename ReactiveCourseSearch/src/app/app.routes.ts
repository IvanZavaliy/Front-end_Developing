import { Routes } from '@angular/router';
import { CoursesPage } from './pages/courses-page/courses-page';
import { CoursesManagerPage } from './pages/courses-manager-page/courses-manager-page';
import { CoursesFilterPage } from './pages/courses-filter-page/courses-filter-page';

export const routes: Routes = [
  { path: '', component: CoursesPage },
  { path: 'manager', component: CoursesManagerPage },
  { path: 'filter', component: CoursesFilterPage },
];
