import type { Delivery } from './delivery.js';
import { DeliveryParticipant } from './delivery-participant.js';
import type { IDeliveryStatus } from './i-delivery-status.js';
import { requireNonNull } from './java-text.js';
import type { Order } from './order.js';
import { Review } from './review.js';

/** Замовник: оформлює замовлення й залишає відгук про доставку. */
export class Customer extends DeliveryParticipant implements IDeliveryStatus {
    readonly address: string;

    constructor(id: string, name: string, address: string) {
        super(id, name);
        this.address = DeliveryParticipant.requireText(address, 'Адреса замовника');
    }

    placeOrder(order: Order): void {
        requireNonNull(order, 'Замовлення не може бути null.');
        if (order.customer !== this) {
            throw new RangeError('Замовлення належить іншому замовнику.');
        }
        console.log(this.name + ' оформлює замовлення.');
        order.submit();
    }

    submitReview(delivery: Delivery, rating: number, comment: string): Review {
        requireNonNull(delivery, 'Доставка не може бути null.');
        if (delivery.order.customer !== this) {
            throw new RangeError('Це замовлення належить іншому замовнику.');
        }
        return new Review('REV-' + delivery.id, this, delivery, rating, comment);
    }

    getDeliveryStatus(): string {
        return 'Замовник готовий отримати замовлення за адресою: ' + this.address;
    }
}
