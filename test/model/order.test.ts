import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BasketItem } from '../../src/model/basket-item.js';
import { Customer } from '../../src/model/customer.js';
import { FailureReason } from '../../src/model/failure-reason.js';
import { Order } from '../../src/model/order.js';
import { OrderStatus } from '../../src/model/order-status.js';
import { PartnerRestaurant } from '../../src/model/partner-restaurant.js';
import { MemoryBasketItemStorage } from '../support/memory-basket-item-storage.js';

/*
 * Клас-ціле Order працює з підставною реалізацією інтерфейсу BasketItemStorageService
 * без SQLite: це доводить, що Order залежить лише від абстракції (інверсія залежностей).
 */
let storage: MemoryBasketItemStorage;
let order: Order;

function names(): string[] {
    return order.listBasketItems().items.map(item => item.dishName);
}

beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    storage = new MemoryBasketItemStorage();
    order = new Order('O-001', new Customer('C-001', 'Олена', 'вул. Хрещатик, 1'),
        new PartnerRestaurant('R-001', 'Ресторан «Смак»'), '18:30', storage);
});

describe('Order з підставним сервісом збереження (К1, К3)', () => {
    it('додає, читає, виправляє й видаляє позиції через інтерфейс сервісу', () => {
        expect(order.addBasketItem(new BasketItem('Борщ український', 1, 150)).message)
            .toBe('Позицію «Борщ український» додано до кошика замовлення O-001.');
        order.addBasketItem(new BasketItem('Вареники з картоплею', 2, 95));
        expect(names()).toEqual(['Борщ український', 'Вареники з картоплею']);

        const updated = order.updateBasketItem('Борщ український', new BasketItem('Борщ український', 2, 140));
        expect(updated.success).toBe(true);
        expect(updated.message).toBe('Позицію «Борщ український» змінено: 2 шт. × 140.00 грн.');
        expect(order.items[0].quantity).toBe(2);

        expect(order.deleteBasketItem('Вареники з картоплею').message)
            .toBe('Позицію «Вареники з картоплею» видалено з кошика замовлення O-001.');
        expect(names()).toEqual(['Борщ український']);
        expect(storage.rows).toHaveLength(1);
    });

    it('сума в повідомленні форматується як у Java (2.675 → 2.68, а не 2.67)', () => {
        order.addBasketItem(new BasketItem('Узвар', 1, 30));
        expect(order.updateBasketItem('Узвар', new BasketItem('Узвар', 3, 2.675)).message)
            .toBe('Позицію «Узвар» змінено: 3 шт. × 2.68 грн.');
    });

    it('читання порожнього кошика повертає успіх без позицій', () => {
        const result = order.listBasketItems();
        expect(result.success).toBe(true);
        expect(result.items).toEqual([]);
        expect(result.message).toBe('Позицій у кошику: 0.');
    });
});

describe('Order: відмови R4–R7 без змін у сховищі', () => {
    beforeEach(() => {
        order.addBasketItem(new BasketItem('Борщ український', 1, 150));
    });

    it('R4: страва не повторюється', () => {
        const before = storage.snapshot();
        const result = order.addBasketItem(new BasketItem('  Борщ український ', 3, 120));
        expect(result.success).toBe(false);
        expect(result.reason).toBe(FailureReason.VALIDATION);
        expect(result.message).toBe('Страва «Борщ український» уже є в кошику. Змініть кількість наявної позиції.');
        expect(storage.snapshot()).toBe(before);
    });

    it('R5: змінювати кошик можна лише в стані «Чернетка»', () => {
        order.submit();
        expect(order.status).toBe(OrderStatus.Submitted);
        const before = storage.snapshot();
        const message = 'Змінювати кошик можна лише для замовлення у стані «Чернетка». Поточний стан: Подано.';
        for (const result of [
            order.addBasketItem(new BasketItem('Узвар', 1, 30)),
            order.updateBasketItem('Борщ український', new BasketItem('Борщ український', 2, 150)),
            order.deleteBasketItem('Борщ український'),
        ]) {
            expect(result.reason).toBe(FailureReason.FORBIDDEN);
            expect(result.message).toBe(message);
        }
        expect(storage.snapshot()).toBe(before);
    });

    it('R6: виправлення чи видалення відсутньої позиції', () => {
        const before = storage.snapshot();
        const message = 'Позиції «Узвар» немає в кошику замовлення O-001.';
        const updated = order.updateBasketItem('Узвар', new BasketItem('Узвар', 1, 30));
        const deleted = order.deleteBasketItem(' Узвар ');
        expect([updated.reason, deleted.reason]).toEqual([FailureReason.NOT_FOUND, FailureReason.NOT_FOUND]);
        expect([updated.message, deleted.message]).toEqual([message, message]);
        expect(storage.snapshot()).toBe(before);
    });

    it('R7: назву страви змінювати не можна', () => {
        const before = storage.snapshot();
        const result = order.updateBasketItem('Борщ український', new BasketItem('Борщ зелений', 2, 150));
        expect(result.reason).toBe(FailureReason.VALIDATION);
        expect(result.message).toBe('Назву страви змінювати не можна: у запиті «Борщ зелений», а позиція '
            + '«Борщ український». Видаліть позицію й додайте нову.');
        expect(storage.snapshot()).toBe(before);
    });

    it('порядок перевірки при виправленні: R5 раніше за R6, R6 раніше за R7', () => {
        expect(order.updateBasketItem('Узвар', new BasketItem('Компот', 1, 30)).reason).toBe(FailureReason.NOT_FOUND);
        order.submit();
        expect(order.updateBasketItem('Узвар', new BasketItem('Компот', 1, 30)).reason).toBe(FailureReason.FORBIDDEN);
    });

    it('збій бази даних стає відмовою STORAGE_ERROR', () => {
        storage.failing = true;
        const listed = order.listBasketItems();
        expect(listed.reason).toBe(FailureReason.STORAGE_ERROR);
        expect(listed.message).toBe('Відмова бази даних: не вдалося прочитати позиції кошика.');
        expect(order.addBasketItem(new BasketItem('Узвар', 1, 30)).message)
            .toBe('Відмова бази даних: не вдалося перевірити страву «Узвар» у кошику.');
    });

    it('addItem кидає виняток з повідомленням відмови (метод задач 002–003)', () => {
        expect(() => order.addItem('Борщ український', 1))
            .toThrow('Страва «Борщ український» уже є в кошику. Змініть кількість наявної позиції.');
        expect(order.addItem('Узвар', 2).items.map(item => [item.dishName, item.unitPrice]))
            .toEqual([['Борщ український', 150], ['Узвар', 100]]);
    });
});
