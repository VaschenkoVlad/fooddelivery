import { BasketItem } from '../model/basket-item.js';
import { FailureReason } from '../model/failure-reason.js';
import { requireNonNull } from '../model/java-text.js';
import { OperationResult } from '../model/operation-result.js';
import type { Order } from '../model/order.js';
import type { ApiResponse } from '../view/api-response.js';
import type { FoodDeliveryWebView } from '../view/food-delivery-web-view.js';

/**
 * Контролер (MVC): отримує від вебсервера значення запиту, викликає модель Order і
 * передає її результат вигляду. Не містить SQL-запитів, не звертається до бази даних
 * і не залежить від вебфреймворку. Правила перевіряє модель: якщо конструктор
 * BasketItem відмовив (R1–R3), контролер лише передає цю відмову вигляду.
 */
export class FoodDeliveryController {
    private readonly order: Order;
    private readonly view: FoodDeliveryWebView;

    constructor(order: Order, view: FoodDeliveryWebView) {
        this.order = requireNonNull(order, 'Замовлення не може бути null.');
        this.view = requireNonNull(view, 'Вигляд не може бути null.');
    }

    /** GET: усі позиції кошика замовлення. */
    list(): ApiResponse {
        return this.view.list(this.order.id, this.order.listBasketItems());
    }

    /** POST: нова позиція кошика. */
    add(dishName: string, quantity: number, unitPrice: number): ApiResponse {
        let item: BasketItem;
        try {
            item = new BasketItem(dishName, quantity, unitPrice);
        } catch (e) {
            return this.view.added(FoodDeliveryController.refusal(e));
        }
        return this.view.added(this.order.addBasketItem(item));
    }

    /** PUT: нові кількість і ціна позиції id (назва страви). */
    update(id: string, dishName: string, quantity: number, unitPrice: number): ApiResponse {
        let item: BasketItem;
        try {
            item = new BasketItem(dishName, quantity, unitPrice);
        } catch (e) {
            return this.view.updated(FoodDeliveryController.refusal(e));
        }
        return this.view.updated(this.order.updateBasketItem(id, item));
    }

    /** DELETE: видалення позиції id (назва страви). */
    delete(id: string): ApiResponse {
        return this.view.deleted(this.order.deleteBasketItem(id));
    }

    // Відмову конструктора BasketItem (RangeError, у Java - IllegalArgumentException) передає як VALIDATION
    private static refusal(error: unknown): OperationResult {
        if (!(error instanceof RangeError)) {
            throw error;
        }
        return OperationResult.failure(FailureReason.VALIDATION, error.message);
    }
}
