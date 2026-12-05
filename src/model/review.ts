import type { Customer } from './customer.js';
import type { Delivery } from './delivery.js';
import { DeliveryParticipant } from './delivery-participant.js';
import { requireNonNull, trimText } from './java-text.js';

/** Відгук замовника про успішну доставку з оцінкою від 1 до 5. */
export class Review {
    readonly id: string;
    readonly customer: Customer;
    readonly delivery: Delivery;
    readonly rating: number;
    readonly comment: string;

    constructor(id: string, customer: Customer, delivery: Delivery, rating: number, comment: string) {
        this.id = DeliveryParticipant.requireText(id, 'Ідентифікатор відгуку');
        this.customer = requireNonNull(customer, 'Замовник не може бути null.');
        this.delivery = requireNonNull(delivery, 'Доставка не може бути null.');
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw new RangeError('Оцінка має бути цілим числом від 1 до 5.');
        }
        requireNonNull(comment, 'Коментар не може бути null.');
        if (delivery.order.customer !== customer) {
            throw new RangeError('Відгук може залишити лише замовник цієї доставки.');
        }
        this.rating = rating;
        this.comment = trimText(comment);
        delivery.registerReview(this);
        console.log('Відгук прийнято. Дякуємо за оцінку ' + rating + ' з 5.');
    }
}
