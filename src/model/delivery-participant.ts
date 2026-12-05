import type { IDeliveryStatus } from './i-delivery-status.js';
import { isBlank, trimText } from './java-text.js';

/** Учасник доставки з ідентифікатором та ім'ям. */
export abstract class DeliveryParticipant implements IDeliveryStatus {
    readonly id: string;
    readonly name: string;

    constructor(id: string, name: string) {
        this.id = DeliveryParticipant.requireText(id, 'Ідентифікатор');
        this.name = DeliveryParticipant.requireText(name, "Ім'я");
    }

    abstract getDeliveryStatus(): string;

    /**
     * Перевіряє обов'язковий текст і відкидає пробіли по краях за правилами Java.
     * У Java метод protected static, але ним користуються також Order, Delivery, Review
     * і MappingService з того самого пакета; у TypeScript пакетного доступу немає.
     */
    static requireText(value: string, fieldName: string): string {
        if (value == null) {
            throw new TypeError(fieldName + ' не може бути null.');
        }
        if (isBlank(value)) {
            throw new RangeError(fieldName + ' не може бути порожнім.');
        }
        return trimText(value);
    }
}
