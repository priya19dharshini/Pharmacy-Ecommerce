
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { Order } from '../../models/order.model';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './order-details.html',
  styleUrl: './order-details.css'
})
export class OrderDetailsComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);

  // Angular Signals
  order = signal<Order | null>(null);
  loading = signal<boolean>(true);
  error = signal<string>('');

  ngOnInit(): void {

    const id = Number(
      this.route.snapshot.paramMap.get('id')
    );

    // Validate order ID
    if (!Number.isInteger(id) || id <= 0) {

      this.error.set('Invalid order ID.');
      this.loading.set(false);

      return;
    }

    this.loadOrder(id);
  }

  // Load order details
  private loadOrder(id: number): void {

    this.loading.set(true);
    this.error.set('');

    this.orderService.getOrderById(id).subscribe({

      next: (order) => {

        console.log('Order details received:', order);

        this.order.set(order);
        this.loading.set(false);

      },

      error: (error: HttpErrorResponse) => {

        console.error('Order details error:', error);

        this.setError(error);
        this.loading.set(false);

      }

    });
  }

  // Handle API errors
  private setError(error: HttpErrorResponse): void {

    const payload = error.error;

    let message = 'Unable to load this order.';

    if (typeof payload === 'string') {

      message = payload;

    } else if (payload?.message) {

      message = payload.message;

    } else if (payload?.title) {

      message = payload.title;

    } else if (error.status === 403) {

      message = 'You are not allowed to view this order.';

    } else if (error.status === 404) {

      message = 'Order not found.';

    }

    this.error.set(message);
  }
}
