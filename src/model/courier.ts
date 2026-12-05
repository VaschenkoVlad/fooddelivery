import type { Delivery } from './delivery.js';
import { DeliveryParticipant } from './delivery-participant.js';
import type { IDeliveryStatus } from './i-delivery-status.js';
import { requireNonNull } from './java-text.js';

/** Кур'єр: приймає доставку й оновлює її статус. */
export class Courier extends DeliveryParticipant implements IDeliveryStatus {
    private readonly availability: boolean;
    private assignedDelivery: Delivery | null = null;

    constructor(id: string, name: string, availability: boolean) {
        super(id, name);
        this.availability = availability;
    }

    acceptDelivery(delivery: Delivery): void {
        requireNonNull(delivery, 'Доставка не може бути null.');
        if (!this.availability) {
            console.log(this.name + " зараз недоступний; замовлення очікує кур'єра.");
            delivery.awaitCourier();
            return;
        }
        if (this.assignedDelivery != null && this.assignedDelivery !== delivery) {
            throw new Error("Кур'єр уже призначений для іншої доставки.");
        }
        if (!delivery.assignCourier(this)) {
            return;
        }
        this.assignedDelivery = delivery;
        console.log(this.name + ' прийняв доставку.');
    }

    updateDeliveryStatus(status: string): void {
        if (this.assignedDelivery == null) {
            throw new Error("Кур'єру ще не призначено доставку.");
        }
        this.assignedDelivery.updateStatus(status);
    }

    /** У Java - метод isAvailable(). */
    get available(): boolean {
        return this.availability;
    }

    getDeliveryStatus(): string {
        return this.availability ? "Кур'єр доступний." : "Кур'єр недоступний.";
    }
}
