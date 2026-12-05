import { DeliveryParticipant } from './delivery-participant.js';
import type { IDeliveryStatus } from './i-delivery-status.js';
import { requireNonNull } from './java-text.js';
import type { Order } from './order.js';

/** Ресторан-партнер: підтверджує, відхиляє й готує власні замовлення. */
export class PartnerRestaurant extends DeliveryParticipant implements IDeliveryStatus {
    constructor(id: string, name: string) {
        super(id, name);
    }

    confirmOrder(order: Order): void {
        this.requireOwnOrder(order);
        order.confirm();
    }

    rejectOrder(order: Order, reason: string): void {
        this.requireOwnOrder(order);
        order.reject(reason);
    }

    startPreparing(order: Order): void {
        this.requireOwnOrder(order);
        order.startPreparing();
    }

    markReady(order: Order): void {
        this.requireOwnOrder(order);
        order.markReady();
    }

    private requireOwnOrder(order: Order): void {
        requireNonNull(order, 'Замовлення не може бути null.');
        if (order.restaurant !== this) {
            throw new RangeError('Замовлення належить іншому ресторану.');
        }
    }

    getDeliveryStatus(): string {
        return 'Ресторан-партнер приймає замовлення.';
    }
}
