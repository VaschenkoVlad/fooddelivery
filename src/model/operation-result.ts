import type { BasketItem } from './basket-item.js';
import type { FailureReason } from './failure-reason.js';

/**
 * Результат операції моделі: успіх або відмова з причиною й поясненням українською.
 * Результат читання містить також позиції кошика.
 */
export class OperationResult {
    readonly items: readonly BasketItem[];

    private constructor(
        readonly success: boolean,
        readonly reason: FailureReason | null,
        readonly message: string,
        items: readonly BasketItem[],
    ) {
        this.items = Object.freeze([...items]);
    }

    /** Успішна зміна даних із повідомленням для користувача. */
    static success(message: string): OperationResult {
        return new OperationResult(true, null, message, []);
    }

    /** Успішне читання позицій кошика. */
    static listed(items: readonly BasketItem[]): OperationResult {
        return new OperationResult(true, null, 'Позицій у кошику: ' + items.length + '.', items);
    }

    /** Відмова: модель нічого не змінила. */
    static failure(reason: FailureReason, message: string): OperationResult {
        if (reason == null) {
            throw new TypeError('Причина відмови не може бути null.');
        }
        return new OperationResult(false, reason, message, []);
    }
}
