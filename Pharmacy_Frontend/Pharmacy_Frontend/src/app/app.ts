
import {
  Component,
  DestroyRef,
  effect,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  RouterLink,
  RouterLinkActive,
  Router,
  RouterOutlet
} from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  catchError,
  of,
  switchMap,
  timer
} from 'rxjs';

import { CartService } from './features/cart/services/cart.service';
import { TokenService } from './core/services/token.service';

import {
  PrescriptionService,
  PrescriptionResponse
} from './features/prescriptions/services/prescription.service';

@Component({
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html'
})
export class App implements OnInit {

  private readonly cartService = inject(CartService);
  private readonly tokenService = inject(TokenService);
  private readonly prescriptionService = inject(PrescriptionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly refreshCustomerCart = effect(() => {
    if (this.tokenService.getRole()?.toLowerCase() === 'customer') {
      this.cartService.refreshCount();
    }
  });

  // Cart
  cartCount = 0;

  // Notifications
  notifications: PrescriptionResponse[] = [];
  notificationCount = 0;
  showNotifications = false;

  // Prescription review popup
  selectedPrescription: PrescriptionResponse | null = null;
  rejectionReason = '';
  isReviewing = false;
  reviewError = '';
  reviewMessage = '';

  ngOnInit(): void {

    // Existing cart count subscription
    this.cartService.cart$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(cart => {
        this.cartCount = cart?.totalItems ?? 0;
      });

    // Refresh prescription notifications every 30 seconds
    timer(0, 30000)
      .pipe(
        switchMap(() => {
          if (this.isAdmin) {
            return this.prescriptionService.getAllPrescriptions();
          }

          if (this.isCustomer) {
            return this.prescriptionService.getMyPrescriptions();
          }

          return of([]);
        }),

        catchError(error => {
          console.error('Failed to load prescription notifications:', error);
          return of([]);
        }),

        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(prescriptions => {

        if (this.isAdmin) {

          this.notifications = prescriptions.filter(
            prescription =>
              prescription.status.toLowerCase() === 'pending'
          );

        } else if (this.isCustomer) {

          this.notifications = prescriptions.filter(
            prescription => {
              const status = prescription.status.toLowerCase();

              return status === 'approved' || status === 'rejected';
            }
          );

        } else {
          this.notifications = [];
        }

        this.notificationCount = this.notifications.length;
      });
  }

  // Authentication and roles

  get isAuthenticated(): boolean {
    return this.tokenService.authenticated();
  }

  get isAdmin(): boolean {
    return this.tokenService.getRole()?.toLowerCase() === 'admin';
  }

  get isCustomer(): boolean {
    return this.tokenService.getRole()?.toLowerCase() === 'customer';
  }

  get isAuthPage(): boolean {
    return this.router.url.startsWith('/auth/');
  }

  // Notification dropdown

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  closeNotifications(): void {
    this.showNotifications = false;
  }

  // Open prescription review popup

  openPrescription(prescription: PrescriptionResponse): void {

    if (!this.isAdmin) {
      return;
    }

    this.selectedPrescription = prescription;
    this.rejectionReason = '';
    this.reviewError = '';
    this.reviewMessage = '';
  }

  // Close prescription popup

  closePrescription(): void {
    this.selectedPrescription = null;
    this.rejectionReason = '';
    this.reviewError = '';
    this.reviewMessage = '';
  }

  // Approve prescription

  approvePrescription(): void {

    if (!this.selectedPrescription || this.isReviewing) {
      return;
    }

    this.reviewPrescription('Approved');
  }

  // Reject prescription

  rejectPrescription(): void {

    if (!this.selectedPrescription || this.isReviewing) {
      return;
    }

    if (!this.rejectionReason.trim()) {
      this.reviewError = 'Please enter a rejection reason.';
      return;
    }

    this.reviewPrescription(
      'Rejected',
      this.rejectionReason.trim()
    );
  }

  // Common review method

  private reviewPrescription(
    status: 'Approved' | 'Rejected',
    reason?: string
  ): void {

    if (!this.selectedPrescription) {
      return;
    }

    this.isReviewing = true;
    this.reviewError = '';
    this.reviewMessage = '';

    this.prescriptionService.reviewPrescription(
      this.selectedPrescription.id,
      status,
      reason
    ).subscribe({

      next: response => {

        this.selectedPrescription = response;

        this.reviewMessage =
          `Prescription ${status.toLowerCase()} successfully.`;

        this.isReviewing = false;

        // Refresh Admin notifications
        this.prescriptionService.getAllPrescriptions().subscribe({

          next: prescriptions => {

            this.notifications = prescriptions.filter(
              prescription =>
                prescription.status.toLowerCase() === 'pending'
            );

            this.notificationCount = this.notifications.length;
          },

          error: error => {
            console.error(
              'Failed to refresh prescriptions:',
              error
            );
          }

        });

      },

      error: error => {

        console.error('Prescription review failed:', error);

        this.reviewError =
          error.error?.message ||
          'Unable to review prescription. Please try again.';

        this.isReviewing = false;
      }

    });
  }

  // Logout

  logout(): void {
    this.tokenService.removeToken();
    void this.router.navigate(['/auth/login']);
  }
  viewPrescriptionFile(id: number): void {
  this.reviewError = '';

  // Open a blank tab immediately to avoid popup blocking.
  const previewWindow = window.open('about:blank', '_blank');

  if (!previewWindow) {
    this.reviewError = 'Please allow popups in your browser.';
    return;
  }

  this.prescriptionService.getPrescriptionFile(id).subscribe({
    next: blob => {
      const fileUrl = URL.createObjectURL(blob);

      previewWindow.location.href = fileUrl;

      // Release the temporary URL later.
      setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    },
    error: error => {
      console.error('Unable to load prescription file:', error);

      previewWindow.close();

      this.reviewError =
        'Unable to open prescription. Please check your login or file permissions.';
    }
  });
}
}
