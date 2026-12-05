import { BasketItem } from './basket-item.js';
import type { BasketItemStorageService } from './basket-item-storage-service.js';
import type { Customer } from './customer.js';
import type { Delivery } from './delivery.js';
import { DeliveryParticipant } from './delivery-participant.js';
import { FailureReason } from './failure-reason.js';
import { formatAmount, requireNonNull, trimText } from './java-text.js';
import { OperationResult } from './operation-result.js';
import { OrderStatus, orderStatusDisplayName } from './order-status.js';
import type { PartnerRestaurant } from './partner-restaurant.js';
import { StorageException } from './storage-exception.js';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DEFAULT_UNIT_PRICE = 100.0;

/** Замовлення - ціле композиції Order - BasketItem і центральний клас моделі. */
export class Order {
    readonly id: string;
    readonly customer: Customer;
    readonly restaurant: PartnerRestaurant;
    readonly requestedDeliveryTime: string;
    private readonly itemList: BasketItem[] = [];
    private currentStatus: OrderStatus = OrderStatus.Draft;
    private currentDelivery: Delivery | null = null;
    // Залежність від абстракції сервісу збереження; впроваджується через конструктор
    private readonly basketItemStorage: BasketItemStorageService;

    constructor(id: string, customer: Customer, restaurant: PartnerRestaurant,
                requestedDeliveryTime: string, basketItemStorage: BasketItemStorageService) {
        this.id = DeliveryParticipant.requireText(id, 'Ідентифікатор замовлення');
        this.customer = requireNonNull(customer, 'Замовник не може бути null.');
        this.restaurant = requireNonNull(restaurant, 'Ресторан не може бути null.');
        this.requestedDeliveryTime = requestedDeliveryTime;
        this.basketItemStorage = requireNonNull(basketItemStorage,
            'Сервіс збереження позицій кошика не може бути null.');
    }

    /** Метод задач 002–003: додає позицію за тими самими правилами, що й вебінтерфейс. */
    addItem(item: BasketItem): Order;
    /** Метод задачі 002: позиція з ціною одиниці за замовчуванням (100 грн). */
    addItem(dishName: string, quantity: number): Order;
    addItem(itemOrName: BasketItem | string, quantity?: number): Order {
        const item = typeof itemOrName === 'string'
            ? new BasketItem(itemOrName, quantity ?? 0, DEFAULT_UNIT_PRICE)
            : itemOrName;
        const result = this.addBasketItem(item);
        if (!result.success) {
            throw new Error(result.message);
        }
        return this;
    }

    /** Читання: повертає позиції кошика, збережені в базі даних. */
    listBasketItems(): OperationResult {
        try {
            this.syncItems();
            return OperationResult.listed(this.itemList);
        } catch (e) {
            return Order.storageFailure(e);
        }
    }

    /** Додавання: R5 (стан «Чернетка») → R4 (страва не повторюється). R1–R3 перевірив конструктор BasketItem. */
    addBasketItem(item: BasketItem): OperationResult {
        requireNonNull(item, 'Позиція кошика не може бути null.');
        if (this.currentStatus !== OrderStatus.Draft) {
            return this.changeForbidden();
        }
        try {
            if (this.basketItemStorage.containsBasketItem(this.id, item.dishName)) {
                return OperationResult.failure(FailureReason.VALIDATION, 'Страва «' + item.dishName
                    + '» уже є в кошику. Змініть кількість наявної позиції.');
            }
            // Ціле композиції передає частину на збереження через інтерфейс сервісу
            this.basketItemStorage.addBasketItem(this.id, item);
            this.syncItems();
            return OperationResult.success('Позицію «' + item.dishName
                + '» додано до кошика замовлення ' + this.id + '.');
        } catch (e) {
            return Order.storageFailure(e);
        }
    }

    /** Виправлення: R5 → R6 (позиція існує) → R7 (назву не змінено); змінюються кількість і ціна. */
    updateBasketItem(dishName: string, item: BasketItem): OperationResult {
        requireNonNull(item, 'Позиція кошика не може бути null.');
        if (this.currentStatus !== OrderStatus.Draft) {
            return this.changeForbidden();
        }
        const name = dishName == null ? '' : trimText(dishName);
        try {
            if (!this.basketItemStorage.containsBasketItem(this.id, name)) {
                return this.notFound(name);
            }
            if (item.dishName !== name) {
                return OperationResult.failure(FailureReason.VALIDATION, 'Назву страви змінювати не можна: у запиті «'
                    + item.dishName + '», а позиція «' + name + '». Видаліть позицію й додайте нову.');
            }
            this.basketItemStorage.updateBasketItem(this.id, item);
            this.syncItems();
            return OperationResult.success('Позицію «' + name + '» змінено: ' + item.quantity + ' шт. × '
                + formatAmount(item.unitPrice) + ' грн.');
        } catch (e) {
            return Order.storageFailure(e);
        }
    }

    /** Видалення: R5 → R6; інших даних позиція не має, номери решти позицій не змінюються. */
    deleteBasketItem(dishName: string): OperationResult {
        if (this.currentStatus !== OrderStatus.Draft) {
            return this.changeForbidden();
        }
        const name = dishName == null ? '' : trimText(dishName);
        try {
            if (!this.basketItemStorage.deleteBasketItem(this.id, name)) {
                return this.notFound(name);
            }
            this.syncItems();
            return OperationResult.success('Позицію «' + name + '» видалено з кошика замовлення ' + this.id + '.');
        } catch (e) {
            return Order.storageFailure(e);
        }
    }

    // Джерело даних - база даних, колекція itemList повторює збережені позиції замовлення
    private syncItems(): void {
        const stored = this.basketItemStorage.findBasketItems(this.id);
        this.itemList.length = 0;
        this.itemList.push(...stored);
    }

    private changeForbidden(): OperationResult {
        return OperationResult.failure(FailureReason.FORBIDDEN, 'Змінювати кошик можна лише для замовлення у стані «'
            + orderStatusDisplayName(OrderStatus.Draft) + '». Поточний стан: '
            + orderStatusDisplayName(this.currentStatus) + '.');
    }

    private notFound(dishName: string): OperationResult {
        return OperationResult.failure(FailureReason.NOT_FOUND,
            'Позиції «' + dishName + '» немає в кошику замовлення ' + this.id + '.');
    }

    // Лише StorageException стає відмовою STORAGE_ERROR; інші помилки, як і в Java, не перехоплюються
    private static storageFailure(error: unknown): OperationResult {
        if (!(error instanceof StorageException)) {
            throw error;
        }
        return OperationResult.failure(FailureReason.STORAGE_ERROR, 'Відмова бази даних: ' + error.message + '.');
    }

    submit(): void {
        if (this.currentStatus !== OrderStatus.Draft) {
            console.log('Замовлення не можна подати зі стану ' + orderStatusDisplayName(this.currentStatus) + '.');
            return;
        }
        if (this.itemList.length === 0) {
            console.log('Не вдалося оформити замовлення: кошик порожній.');
            return;
        }
        if (!Order.isAvailableDeliveryTime(this.requestedDeliveryTime)) {
            console.log('Не вдалося оформити замовлення: час доставки має бути від 10:00 до 22:00 у форматі HH:mm.');
            return;
        }
        this.currentStatus = OrderStatus.Submitted;
        console.log('Замовлення ' + this.id + ' подано на розгляд ресторану.');
    }

    confirm(): void {
        if (this.currentStatus === OrderStatus.Accepted) {
            console.log('Повторне підтвердження проігноровано; замовлення вже прийняте.');
            return;
        }
        if (this.currentStatus !== OrderStatus.Submitted) {
            console.log('Замовлення можна підтвердити лише після подання.');
            return;
        }
        this.currentStatus = OrderStatus.Accepted;
        console.log('Ресторан підтвердив замовлення ' + this.id + '.');
    }

    startPreparing(): void {
        if (this.currentStatus !== OrderStatus.Accepted) {
            console.log('Приготування можна почати лише для прийнятого замовлення.');
            return;
        }
        this.currentStatus = OrderStatus.Preparing;
        console.log('Ресторан почав готувати замовлення.');
    }

    markReady(): void {
        if (this.currentStatus === OrderStatus.ReadyForPickup) {
            console.log('Повторне повідомлення про готовність проігноровано.');
            return;
        }
        if (this.currentStatus !== OrderStatus.Preparing) {
            console.log('Готовим можна позначити лише замовлення, яке готують.');
            return;
        }
        this.currentStatus = OrderStatus.ReadyForPickup;
        console.log("Замовлення готове до забору кур'єром.");
    }

    reject(reason: string): void {
        const rejectionReason = DeliveryParticipant.requireText(reason, 'Причина відхилення');
        if (this.currentStatus !== OrderStatus.Submitted) {
            console.log('Відхилити можна лише подане замовлення.');
            return;
        }
        this.currentStatus = OrderStatus.Rejected;
        console.log('Ресторан відхилив замовлення: ' + rejectionReason);
    }

    cancel(): void {
        if (this.currentStatus === OrderStatus.Cancelled) {
            return;
        }
        if (this.currentStatus !== OrderStatus.Draft && this.currentStatus !== OrderStatus.Submitted) {
            console.log('Замовлення вже не можна скасувати.');
            return;
        }
        this.currentStatus = OrderStatus.Cancelled;
        console.log('Замовлення скасовано.');
    }

    get status(): OrderStatus {
        return this.currentStatus;
    }

    /** Позиції кошика лише для читання (у Java - Collections.unmodifiableList). */
    get items(): readonly BasketItem[] {
        return [...this.itemList];
    }

    get delivery(): Delivery | null {
        return this.currentDelivery;
    }

    private static isAvailableDeliveryTime(time: string | null): boolean {
        if (time == null) {
            return false;
        }
        const match = TIME_PATTERN.exec(time);
        if (match == null) {
            return false;
        }
        const minutesSinceMidnight = Number(match[1]) * 60 + Number(match[2]);
        return minutesSinceMidnight >= 10 * 60 && minutesSinceMidnight <= 22 * 60;
    }

    // Методи нижче в Java мають доступ у межах пакета: їх викликають лише Delivery й Courier

    /** Лише для класів моделі (Delivery). */
    markAwaitingCourier(): void {
        if (this.currentStatus === OrderStatus.ReadyForPickup) {
            this.currentStatus = OrderStatus.AwaitingCourier;
        }
    }

    /** Лише для класів моделі (Delivery). */
    markInTransit(): void {
        if (this.currentStatus === OrderStatus.ReadyForPickup || this.currentStatus === OrderStatus.AwaitingCourier) {
            this.currentStatus = OrderStatus.InTransit;
        }
    }

    /** Лише для класів моделі (Delivery). */
    markPickupFailed(): void {
        if (this.currentStatus === OrderStatus.ReadyForPickup || this.currentStatus === OrderStatus.AwaitingCourier) {
            this.currentStatus = OrderStatus.PickupFailed;
        }
    }

    /** Лише для класів моделі (Delivery). */
    markDelivered(): void {
        if (this.currentStatus === OrderStatus.InTransit) {
            this.currentStatus = OrderStatus.Delivered;
        }
    }

    /** Лише для класів моделі (Delivery). */
    attachDelivery(newDelivery: Delivery): void {
        requireNonNull(newDelivery, 'Доставка не може бути null.');
        if (this.currentDelivery != null) {
            throw new Error('Для замовлення вже створено доставку.');
        }
        this.currentDelivery = newDelivery;
    }
}

