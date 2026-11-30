
import { Routes } from '@angular/router';

export const CATEGORY_ROUTES: Routes = [
  // View medicines belonging to a specific category
  {
    path: ':id/medicines',
    loadComponent: () =>
      import('./components/category-medicines/category-medicines.component')
        .then(component => component.CategoryMedicinesComponent)
  },

  // Category list
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./components/category-list/category-list.component')
        .then(component => component.CategoryListComponent)
  },

  // Add category
  {
    path: 'add',
    loadComponent: () =>
      import('./components/category-form/category-form.component')
        .then(component => component.CategoryFormComponent)
  },

  // Edit category
  {
    path: 'edit/:id',
    loadComponent: () =>
      import('./components/category-form/category-form.component')
        .then(component => component.CategoryFormComponent)
  }
];
