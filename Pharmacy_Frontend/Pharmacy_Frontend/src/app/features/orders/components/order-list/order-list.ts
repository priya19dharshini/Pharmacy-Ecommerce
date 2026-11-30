
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { Order } from '../../models/order.model';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './order-list.html',
  styleUrl: './order-list.css'
})
export class OrderListComponent implements OnInit {

  private readonly orderService = inject(OrderService);

  // Angular Signals
  orders = signal<Order[]>([]);
  loading = signal<boolean>(true);
  error = signal<string>('');
  success = signal<string>('');

  cancellingId = signal<number | null>(null);
  confirmingId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadOrders();
  }

  // Load all orders
  loadOrders(): void {

    this.loading.set(true);
    this.error.set('');

    this.orderService.getMyOrders().subscribe({

      next: (orders) => {

        const sortedOrders = [...orders].sort(
          (a, b) =>
            new Date(b.orderDate).getTime() -
            new Date(a.orderDate).getTime()
        );

        this.orders.set(sortedOrders);
        this.loading.set(false);

      },

      error: (error: HttpErrorResponse) => {

        this.setError(error);
        this.loading.set(false);

      }

    });
  }

  // Check whether order can be cancelled
  canCancel(order: Order): boolean {

    return order.status === 'Placed';

  }

  // Request cancellation
  requestCancel(order: Order): void {

    if (this.confirmingId() === order.id) {

      this.confirmCancel(order.id);
      return;

    }

    this.confirmingId.set(order.id);

  }

  // Check cancellation confirmation
  cancelConfirmation(order: Order): boolean {

    return this.confirmingId() === order.id;

  }

  // Confirm and cancel order
  private confirmCancel(id: number): void {

    this.cancellingId.set(id);
    this.success.set('');
    this.error.set('');

    this.orderService.cancelOrder(id).subscribe({

      next: () => {

        this.confirmingId.set(null);
        this.cancellingId.set(null);

        this.success.set('Order cancelled successfully.');

        this.loadOrders();

      },

      error: (error: HttpErrorResponse) => {

        this.confirmingId.set(null);
        this.cancellingId.set(null);

        this.setError(error);

      }

    });
  }

  // Handle API errors
  private setError(error: HttpErrorResponse): void {

    const payload = error.error;

    let message = 'Unable to load or cancel the order.';

    if (typeof payload === 'string') {

      message = payload;

    } else if (payload?.message) {

      message = payload.message;

    } else if (payload?.title) {

      message = payload.title;

    } else if (error.status === 403) {

      message = 'You are not allowed to access these orders.';

    } else if (error.status === 404) {

      message = 'Order not found.';

    }

    this.error.set(message);

  }
}
