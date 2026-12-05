import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BasketItem } from '../../src/model/basket-item.js';
import { Courier } from '../../src/model/courier.js';
import { Customer } from '../../src/model/customer.js';
import { Delivery } from '../../src/model/delivery.js';
import { MappingService } from '../../src/model/mapping-service.js';
import { Order } from '../../src/model/order.js';
import { orderStatusDisplayName } from '../../src/model/order-status.js';
import { PartnerRestaurant } from '../../src/model/partner-restaurant.js';
import { MemoryBasketItemStorage } from '../support/memory-basket-item-storage.js';

/*
 * Той самий сценарій, що й test/fixtures/DomainLifecycleCheck.java, виконаний на класах
 * TypeScript. Повідомлення порівнюються рядок за рядком з виводом Java-версії
 * (test/fixtures/domain-lifecycle.java.txt).
 */
const JAVA_OUTPUT = readFileSync(path.join(import.meta.dirname, '..', 'fixtures', 'domain-lifecycle.java.txt'), 'utf8')
    .split(/\r?\n/)
    .filter(line => line.length > 0);

let lines: string[];

beforeEach(() => {
    lines = [];
    vi.spyOn(console, 'log').mockImplementation((message: unknown) => {
        lines.push(String(message));
    });
});

afterEach(() => {
    vi.restoreAllMocks();
});

function print(text: string): void {
    lines.push(text);
}

function state(label: string, order: Order): void {
    print('[' + label + '] ' + orderStatusDisplayName(order.status));
}

function attempt(action: () => unknown): void {
    try {
        action();
    } catch (e) {
        print('! ' + (e as Error).message);
    }
}

function runScenario(): void {
    const customer = new Customer('C-001', 'Олена', 'вул. Хрещатик, 1');
    const restaurant = new PartnerRestaurant('R-001', 'Ресторан «Смак»');
    const busy = new Courier('K-001', 'Петро', false);
    const courier = new Courier('K-002', 'Андрій', true);
    print(customer.getDeliveryStatus());
    print(restaurant.getDeliveryStatus());
    print(busy.getDeliveryStatus());
    print(courier.getDeliveryStatus());

    const empty = new Order('O-100', customer, restaurant, '18:30', new MemoryBasketItemStorage());
    empty.submit();
    empty.confirm();
    const late = new Order('O-101', customer, restaurant, '23:30', new MemoryBasketItemStorage());
    late.addItem('Узвар', 1);
    late.submit();
    state('O-101', late);

    const rejected = new Order('O-102', customer, restaurant, '12:00', new MemoryBasketItemStorage());
    rejected.addItem(new BasketItem('Деруни', 2, 85.5));
    customer.placeOrder(rejected);
    attempt(() => rejected.reject('  '));
    restaurant.rejectOrder(rejected, '  Немає інгредієнтів  ');
    rejected.cancel();
    state('O-102', rejected);

    const cancelled = new Order('O-103', customer, restaurant, '12:00', new MemoryBasketItemStorage());
    cancelled.cancel();
    cancelled.cancel();
    state('O-103', cancelled);

    const order = new Order('O-001', customer, restaurant, '18:30', new MemoryBasketItemStorage());
    order.addItem(new BasketItem('Борщ український', 1, 150));
    attempt(() => order.addItem(new BasketItem('Борщ український', 1, 150)));
    order.startPreparing();
    customer.placeOrder(order);
    order.submit();
    restaurant.confirmOrder(order);
    restaurant.confirmOrder(order);
    order.markReady();
    restaurant.startPreparing(order);
    restaurant.markReady(order);
    restaurant.markReady(order);
    order.cancel();
    state('O-001', order);

    const delivery = new Delivery('D-001', order, new MappingService());
    attempt(() => new Delivery('D-002', order, new MappingService()));
    delivery.start();
    busy.acceptDelivery(delivery);
    state('O-001', order);
    print(delivery.trackingDetails);
    courier.acceptDelivery(delivery);
    courier.acceptDelivery(delivery);
    delivery.updateStatus("Кур'єр у дорозі");
    delivery.start();
    delivery.start();
    state('O-001', order);
    courier.updateDeliveryStatus("Кур'єр проїжджає міст");
    delivery.reportObstacle('Затор на мосту');
    delivery.complete();
    delivery.updateStatus('InTransit');
    attempt(() => customer.submitReview(delivery, 5, 'Смачно'));
    delivery.complete();
    delivery.complete();
    delivery.reportObstacle('Запізно');
    state('O-001', order);
    print(delivery.status + ' | ' + delivery.trackingDetails);
    attempt(() => customer.submitReview(delivery, 6, 'Забагато'));
    const review = customer.submitReview(delivery, 5, '  Смачно й гаряче  ');
    print(review.id + ' | ' + review.rating + ' | ' + review.comment);
    attempt(() => customer.submitReview(delivery, 4, 'Ще раз'));

    const failed = new Order('O-104', customer, restaurant, '12:00', new MemoryBasketItemStorage());
    failed.addItem('Вареники', 3);
    customer.placeOrder(failed);
    restaurant.confirmOrder(failed);
    restaurant.startPreparing(failed);
    restaurant.markReady(failed);
    const failedDelivery = new Delivery('D-104', failed, new MappingService());
    failedDelivery.reportObstacle('Ресторан зачинено');
    state('O-104', failed);
    attempt(() => courier.acceptDelivery(failedDelivery));
    const second = new Courier('K-003', 'Марія', true);
    second.acceptDelivery(failedDelivery);
    failedDelivery.reportObstacle('Ресторан зачинено');
    state('O-104', failed);
    print(failedDelivery.status + ' | ' + failedDelivery.trackingDetails);
    failedDelivery.complete();
    attempt(() => new Courier('K-004', ' ', true));
    attempt(() => new MappingService().getRouteDetails('', 'вул. Хрещатик, 1'));
}

describe('класи предметної області (К1, К5–К7)', () => {
    it('сценарій від оформлення до відгуку дає ті самі повідомлення, що й Java-версія', () => {
        runScenario();
        expect(JAVA_OUTPUT.length).toBe(70);
        expect(lines).toEqual(JAVA_OUTPUT);
    });
});
