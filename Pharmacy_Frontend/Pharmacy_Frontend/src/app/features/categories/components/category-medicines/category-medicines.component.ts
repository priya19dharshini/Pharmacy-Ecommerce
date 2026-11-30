
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, finalize } from 'rxjs';

import { Category } from '../../models/category.model';
import { CategoryService } from '../../services/category.service';
import { Medicine } from '../../../medicines/models/medicine.model';
import { MedicineService } from '../../../medicines/services/medicine.service';

@Component({
  selector: 'app-category-medicines',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './category-medicines.component.html',
  styleUrl: './category-medicines.component.css'
})
export class CategoryMedicinesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly categoryService = inject(CategoryService);
  private readonly medicineService = inject(MedicineService);
  private readonly destroyRef = inject(DestroyRef);

  readonly category = signal<Category | null>(null);
  readonly medicines = signal<Medicine[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly deletingId = signal<number | null>(null);

  ngOnInit(): void {
    const categoryId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(categoryId) || categoryId < 1) {
      this.errorMessage.set('Invalid category ID.');
      this.loading.set(false);
      return;
    }

    this.loadCategoryMedicines(categoryId);
  }

  private loadCategoryMedicines(categoryId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');

    forkJoin({
      category: this.categoryService.getById(categoryId),
      medicines: this.medicineService.getAllMedicines()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: result => {
          this.category.set(result.category);
          this.medicines.set(
            result.medicines.filter(
              medicine => medicine.categoryId === categoryId
            )
          );
        },
        error: error => {
          this.errorMessage.set(
            error?.error?.message ?? 'Unable to load category medicines.'
          );
        }
      });
  }

  deleteMedicine(medicine: Medicine): void {
    const confirmed = confirm(
      `Are you sure you want to delete "${medicine.name}"?`
    );

    if (!confirmed) {
      return;
    }

    this.deletingId.set(medicine.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.medicineService.deleteMedicine(medicine.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deletingId.set(null))
      )
      .subscribe({
        next: () => {
          this.medicines.update(items =>
            items.filter(item => item.id !== medicine.id)
          );

          this.successMessage.set(
            `${medicine.name} deleted successfully.`
          );
        },
        error: error => {
          this.errorMessage.set(
            error?.error?.message ?? 'Unable to delete medicine.'
          );
        }
      });
  }
}
