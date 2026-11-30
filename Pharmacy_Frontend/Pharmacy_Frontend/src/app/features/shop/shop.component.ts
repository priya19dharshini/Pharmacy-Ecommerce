
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '../categories/models/category.model';
import { CategoryService } from '../categories/services/category.service';
import { Medicine } from '../medicines/models/medicine.model';
import { MedicineService } from '../medicines/services/medicine.service';
import { CartService } from '../cart/services/cart.service';
import { PrescriptionService } from '../prescriptions/services/prescription.service';
@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.css'
})
export class ShopComponent implements OnInit {
  private readonly categoriesApi = inject(CategoryService);
  private readonly medicinesApi = inject(MedicineService);
  private readonly cartApi = inject(CartService);
  private readonly prescriptionApi = inject(PrescriptionService);
  readonly categories = signal<Category[]>([]);
  readonly medicines = signal<Medicine[]>([]);
  readonly uploadingPrescription = signal(false);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly addingId = signal<number | null>(null);
  readonly success = signal('');

  // Prescription upload form state
  readonly selectedMedicine = signal<Medicine | null>(null);
  readonly prescriptionFile = signal<File | null>(null);
  readonly prescriptionQuantity = signal(1);

  readonly groups = computed(() =>
    this.categories()
      .filter(c => c.isActive)
      .map(category => ({
        category,
        medicines: this.medicines().filter(
          m => m.isActive && m.categoryId === category.id
        )
      }))
      .filter(group => group.medicines.length)
  );

  ngOnInit(): void {
    this.loading.set(true);

    Promise.all([
      this.categoriesApi.getAll().toPromise(),
      this.medicinesApi.getAllMedicines().toPromise()
    ])
      .then(([categories, medicines]) => {
        this.categories.set(categories ?? []);
        this.medicines.set(medicines ?? []);
      })
      .catch(() => {
        this.error.set(
          'Unable to load categories and medicines. Please check the API connection.'
        );
      })
      .finally(() => this.loading.set(false));
  }

  addToCart(medicine: Medicine): void {
    this.error.set('');
    this.success.set('');

    if (medicine.requiresPrescription) {
      this.openPrescriptionForm(medicine);
      return;
    }

    this.addingId.set(medicine.id);

    this.cartApi.addToCart(medicine.id, 1).subscribe({
      next: () => this.success.set(`${medicine.name} added to cart.`),
      error: e => {
        this.error.set(
          e?.error?.message ?? 'Unable to add this medicine to cart.'
        );
        this.addingId.set(null);
      },
      complete: () => this.addingId.set(null)
    });
  }

  openPrescriptionForm(medicine: Medicine): void {
    this.selectedMedicine.set(medicine);
    this.prescriptionFile.set(null);
    this.prescriptionQuantity.set(1);
    this.error.set('');
    this.success.set('');
  }

  closePrescriptionForm(): void {
    this.selectedMedicine.set(null);
    this.prescriptionFile.set(null);
    this.prescriptionQuantity.set(1);
  }

  onPrescriptionFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.prescriptionFile.set(input.files?.[0] ?? null);
  }

  onPrescriptionQuantityChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const quantity = Number(input.value);

    this.prescriptionQuantity.set(
      Number.isInteger(quantity) && quantity > 0 ? quantity : 1
    );
  }

  submitPrescription(): void {
  const medicine = this.selectedMedicine();
  const file = this.prescriptionFile();
  const quantity = this.prescriptionQuantity();

  this.error.set('');
  this.success.set('');

  if (!medicine) {
    this.error.set('Please select a medicine.');
    return;
  }

  if (!file) {
    this.error.set('Please select a prescription file.');
    return;
  }

  if (!Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > medicine.stockQuantity) {
    this.error.set('Please enter a valid quantity within available stock.');
    return;
  }

  this.uploadingPrescription.set(true);

  this.prescriptionApi.uploadPrescription(
    file,
    medicine.id,
    quantity
  ).subscribe({
    next: response => {
      this.success.set(
        `Prescription uploaded successfully for ${medicine.name}. Status: ${response.status}. Please wait for admin approval.`
      );

      this.closePrescriptionForm();
    },
    error: e => {
      this.error.set(
        e?.error?.message ?? 'Unable to upload prescription.'
      );

      this.uploadingPrescription.set(false);
    },
    complete: () => {
      this.uploadingPrescription.set(false);
    }
  });
}
}
