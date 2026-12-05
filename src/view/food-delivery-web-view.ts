import { FailureReason } from '../model/failure-reason.js';
import type { OperationResult } from '../model/operation-result.js';
import { ApiResponse } from './api-response.js';
import { BasketItemRow } from './basket-item-row.js';
import { BasketListBody } from './basket-list-body.js';
import { MessageBody } from './message-body.js';

/**
 * Вигляд (MVC), серверна частина: перетворює результат моделі на відповідь із кодом
 * стану HTTP і даними. Єдине місце, де причина відмови стає кодом стану. Не залежить
 * від вебфреймворку, не змінює модель і не містить правил предметної області.
 */
export class FoodDeliveryWebView {

    /** Читання: 200 зі списком позицій або код відмови. */
    list(orderId: string, result: OperationResult): ApiResponse {
        if (!result.success) {
            return this.failure(result);
        }
        const rows = result.items.map(item => new BasketItemRow(item.dishName, item.quantity, item.unitPrice));
        return new ApiResponse(200, new BasketListBody(orderId, rows));
    }

    /** Додавання: 201 або код відмови. */
    added(result: OperationResult): ApiResponse {
        return this.message(result, 201);
    }

    /** Виправлення: 200 або код відмови. */
    updated(result: OperationResult): ApiResponse {
        return this.message(result, 200);
    }

    /** Видалення: 200 або код відмови. */
    deleted(result: OperationResult): ApiResponse {
        return this.message(result, 200);
    }

    private message(result: OperationResult, successStatus: number): ApiResponse {
        if (!result.success) {
            return this.failure(result);
        }
        return new ApiResponse(successStatus, new MessageBody(result.message));
    }

    private failure(result: OperationResult): ApiResponse {
        return new ApiResponse(this.statusOf(result.reason as FailureReason), new MessageBody(result.message));
    }

    private statusOf(reason: FailureReason): number {
        switch (reason) {
            case FailureReason.VALIDATION:
                return 400;
            case FailureReason.NOT_FOUND:
                return 404;
            case FailureReason.FORBIDDEN:
                return 409;
            case FailureReason.STORAGE_ERROR:
                return 500;
        }
    }
}
