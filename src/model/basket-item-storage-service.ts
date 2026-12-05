import type { BasketItem } from './basket-item.js';

/**
 * Сервіс збереження позицій кошика (частин композиції Order - BasketItem).
 * Належить до моделі: методи названо мовою предметної області, а SQL-запити
 * розташовано лише в реалізації (принцип X конституції). Замовлення залежить
 * тільки від цієї абстракції (принцип IX, інверсія залежностей).
 * Якщо дані не вдалося прочитати чи змінити, реалізація кидає StorageException.
 */
export interface BasketItemStorageService {
    /** Повертає позиції кошика замовлення в порядку їх додавання. */
    findBasketItems(orderId: string): BasketItem[];

    /** Перевіряє, чи є страва з такою назвою в кошику замовлення. */
    containsBasketItem(orderId: string, dishName: string): boolean;

    /** Додає позицію в кінець кошика замовлення. */
    addBasketItem(orderId: string, item: BasketItem): void;

    /**
     * Записує нові кількість і ціну позиції з назвою item.dishName.
     * Повертає false, якщо такої позиції в кошику немає.
     */
    updateBasketItem(orderId: string, item: BasketItem): boolean;

    /** Видаляє позицію з кошика; повертає false, якщо такої позиції немає. */
    deleteBasketItem(orderId: string, dishName: string): boolean;
}
