
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { Cart } from '../../../cart/models/cart.model';
import { CartService } from '../../../cart/services/cart.service';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class CheckoutComponent implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly cartService = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  // Angular Signals
  cart = signal<Cart | null>(null);
  loading = signal<boolean>(true);
  submitting = signal<boolean>(false);
  error = signal<string>('');

  // Checkout form
  readonly form = this.fb.nonNullable.group({
    deliveryAddress: [
      '',
      [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(500)
      ]
    ],

    paymentMethod: [
      'COD' as 'COD',
      Validators.required
    ],

    prescriptionId: [
      null as number | null
    ]
  });

  ngOnInit(): void {
    this.loadCheckout();
  }

  // Load cart details
  loadCheckout(): void {

    this.loading.set(true);
    this.error.set('');

    this.cartService.getCart().subscribe({

      next: (cart) => {

        console.log('Checkout cart response:', cart);

        this.cart.set(cart);
        this.loading.set(false);

      },

      error: (error: HttpErrorResponse) => {

        console.error('Checkout loading error:', error);

        this.loading.set(false);
        this.setError(error);

      }

    });
  }

  // Place order
  placeOrder(): void {

    if (this.submitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const currentCart = this.cart();

    if (!currentCart?.items?.length) {
      this.error.set('Your cart is empty.');
      return;
    }

    this.submitting.set(true);
    this.error.set('');

    const value = this.form.getRawValue();

    this.orderService.placeOrder({

      deliveryAddress: value.deliveryAddress.trim(),

      paymentMethod: 'COD',

      prescriptionId: value.prescriptionId

    }).subscribe({

      next: (order) => {

        console.log('Order created successfully:', order);

        // Clear cart after successful order
        this.cartService.clearCart().subscribe({

          next: () => {
            console.log('Cart cleared successfully.');
          },

          error: (error) => {
            console.error('Cart clearing error:', error);
          },

          complete: () => {
            this.submitting.set(false);
            this.router.navigate(['/orders', order.id]);
          }

        });

      },

      error: (error: HttpErrorResponse) => {

        console.error('Place order error:', error);

        this.submitting.set(false);
        this.setError(error);

      }

    });
  }

  // Handle API errors
  private setError(error: HttpErrorResponse): void {

    const payload = error.error;

    let message = 'Unable to place the order. Please try again.';

    if (typeof payload === 'string') {

      message = payload;

    } else if (payload?.message) {

      message = payload.message;

    } else if (payload?.title) {

      message = payload.title;

    } else if (error.status === 400) {

      message = 'Please check the cart and delivery details.';

    } else if (error.status === 404) {

      message = 'The order or medicine could not be found.';

    }

    this.error.set(message);
  }
}
