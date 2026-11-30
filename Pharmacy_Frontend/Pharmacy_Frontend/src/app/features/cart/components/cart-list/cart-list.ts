
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { CartService } from '../../services/cart.service';
import { Cart } from '../../models/cart.model';
import { CartItemComponent } from '../cart-item/cart-item';

@Component({
  selector: 'app-cart-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CartItemComponent
  ],
  templateUrl: './cart-list.html',
  styleUrl: './cart-list.css'
})
export class CartListComponent implements OnInit {

  private readonly cartService = inject(CartService);

  // Angular Signals
  cart = signal<Cart | null>(null);
  loading = signal<boolean>(true);
  error = signal<string>('');
  success = signal<string>('');
  confirmingClear = signal<boolean>(false);

  ngOnInit(): void {
    this.loadCart();
  }

  // Load cart
  loadCart(): void {
    this.loading.set(true);
    this.error.set('');

    this.cartService.getCart().subscribe({
      next: (cart) => {
        this.cart.set(cart);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.setError(error);
      }
    });
  }

  // Update item quantity
  updateQuantity(event: {
    itemId: number;
    quantity: number;
  }): void {

    this.error.set('');
    this.success.set('');

    this.cartService.updateCartItem(
      event.itemId,
      event.quantity
    ).subscribe({
      next: (cart) => {
        this.cart.set(cart);
        this.success.set('Cart quantity updated.');
      },
      error: (error: HttpErrorResponse) => {
        this.setError(error);
      }
    });
  }

  // Remove cart item
  removeItem(itemId: number): void {

    this.error.set('');
    this.success.set('');

    this.cartService.removeCartItem(itemId).subscribe({
      next: () => {
        this.success.set('Item removed from cart.');
        this.loadCart();
      },
      error: (error: HttpErrorResponse) => {
        this.setError(error);
      }
    });
  }

  // Clear entire cart
  clearCart(): void {

    if (!this.confirmingClear()) {
      this.confirmingClear.set(true);
      return;
    }

    this.cartService.clearCart().subscribe({
      next: () => {
        this.cart.set({
          id: 0,
          items: [],
          totalItems: 0,
          totalAmount: 0
        });

        this.confirmingClear.set(false);
        this.success.set('Cart cleared.');
        this.error.set('');
      },
      error: (error: HttpErrorResponse) => {
        this.confirmingClear.set(false);
        this.setError(error);
      }
    });
  }

  // Handle API errors
  private setError(error: HttpErrorResponse): void {

    const payload = error.error;

    let message = 'Unable to update the cart. Please try again.';

    if (typeof payload === 'string') {
      message = payload;
    } else if (payload?.message) {
      message = payload.message;
    } else if (payload?.title) {
      message = payload.title;
    } else if (error.status === 404) {
      message = 'The cart or medicine could not be found.';
    } else if (error.status === 400) {
      message = 'Invalid cart request.';
    }

    this.error.set(message);
  }
}
