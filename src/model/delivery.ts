import type { Courier } from './courier.js';
import { DeliveryParticipant } from './delivery-participant.js';
import { DeliveryStatus } from './delivery-status.js';
import { requireNonNull } from './java-text.js';
import type { MappingService } from './mapping-service.js';
import type { Order } from './order.js';
import { OrderStatus } from './order-status.js';
import type { Review } from './review.js';

/** Доставка готового замовлення кур'єром з імітованим маршрутом. */
export class Delivery {
    readonly id: string;
    readonly order: Order;
    readonly mappingService: MappingService;
    private currentStatus: DeliveryStatus = DeliveryStatus.AwaitingCourier;
    private details = "Очікується призначення кур'єра.";
    private obstacleReported = false;
    private assignedCourier: Courier | null = null;
    private registeredReview: Review | null = null;

    constructor(id: string, order: Order, mappingService: MappingService) {
        this.id = DeliveryParticipant.requireText(id, 'Ідентифікатор доставки');
        this.order = requireNonNull(order, 'Замовлення не може бути null.');
        this.mappingService = requireNonNull(mappingService, 'Сервіс маршруту не може бути null.');
        if (order.status !== OrderStatus.ReadyForPickup && order.status !== OrderStatus.AwaitingCourier) {
            throw new Error('Доставку можна створити лише для готового до забору замовлення.');
        }
        order.attachDelivery(this);
    }

    /** Лише для класів моделі (Courier): у Java доступ у межах пакета. */
    assignCourier(courier: Courier): boolean {
        requireNonNull(courier, "Кур'єр не може бути null.");
        if (this.currentStatus === DeliveryStatus.Delivered || this.currentStatus === DeliveryStatus.PickupFailed) {
            console.log("До завершеної доставки не можна призначити кур'єра.");
            return false;
        }
        if (this.assignedCourier != null && this.assignedCourier !== courier) {
            throw new Error("Для доставки вже призначено іншого кур'єра.");
        }
        if (this.assignedCourier === courier) {
            return true;
        }
        this.assignedCourier = courier;
        this.details = "Кур'єра призначено: " + courier.name + '.';
        console.log(this.details);
        return true;
    }

    start(): void {
        if (this.currentStatus === DeliveryStatus.InTransit) {
            console.log('Повторну подію забору проігноровано; доставка вже триває.');
            return;
        }
        if (this.currentStatus !== DeliveryStatus.AwaitingCourier
            || (this.order.status !== OrderStatus.ReadyForPickup
                && this.order.status !== OrderStatus.AwaitingCourier)) {
            console.log('Доставку не можна почати в поточному стані.');
            return;
        }
        if (this.assignedCourier == null) {
            this.awaitCourier();
            return;
        }
        this.currentStatus = DeliveryStatus.InTransit;
        this.details = "Кур'єр забрав замовлення.";
        this.order.markInTransit();
        console.log(this.details);
        this.mappingService.getRouteDetails(this.order.restaurant.name, this.order.customer.address);
    }

    updateStatus(statusDetails: string): void {
        const details = DeliveryParticipant.requireText(statusDetails, 'Статус відстеження');
        if (this.currentStatus !== DeliveryStatus.InTransit) {
            console.log('Оновлювати відстеження можна лише під час доставки.');
            return;
        }
        if (this.obstacleReported && details === 'InTransit') {
            this.obstacleReported = false;
            this.details = 'Доставку відновлено після перешкоди.';
            console.log(this.details);
            return;
        }
        this.details = details;
        console.log('Оновлення доставки: ' + details);
    }

    complete(): void {
        if (this.currentStatus === DeliveryStatus.Delivered) {
            console.log('Повторне завершення проігноровано; доставка вже виконана.');
            return;
        }
        if (this.currentStatus !== DeliveryStatus.InTransit || this.obstacleReported) {
            console.log('Доставку не можна завершити: вона не триває або перешкоду ще не усунуто.');
            return;
        }
        this.currentStatus = DeliveryStatus.Delivered;
        this.details = 'Замовлення доставлено.';
        this.order.markDelivered();
        console.log(this.details);
    }

    reportObstacle(reason: string): void {
        const obstacle = DeliveryParticipant.requireText(reason, 'Опис перешкоди');
        if (this.currentStatus === DeliveryStatus.Delivered || this.currentStatus === DeliveryStatus.PickupFailed) {
            console.log('Для завершеної доставки не можна зареєструвати перешкоду.');
            return;
        }
        if (this.currentStatus === DeliveryStatus.InTransit) {
            this.obstacleReported = true;
            this.details = 'Перешкода під час доставки: ' + obstacle;
            console.log(this.details + '. Доставку не позначено завершеною.');
            return;
        }
        if (this.assignedCourier == null) {
            this.awaitCourier();
            return;
        }
        this.currentStatus = DeliveryStatus.PickupFailed;
        this.details = 'Забір не відбувся: ' + obstacle;
        this.order.markPickupFailed();
        console.log(this.details + '. Замовлення не доставлено.');
    }

    get status(): DeliveryStatus {
        return this.currentStatus;
    }

    get trackingDetails(): string {
        return this.details;
    }

    get courier(): Courier | null {
        return this.assignedCourier;
    }

    get review(): Review | null {
        return this.registeredReview;
    }

    /** Лише для класів моделі (Courier): у Java доступ у межах пакета. */
    awaitCourier(): void {
        if (this.currentStatus === DeliveryStatus.AwaitingCourier) {
            this.order.markAwaitingCourier();
            this.details = "Очікується призначення кур'єра.";
            return;
        }
        if (this.currentStatus !== DeliveryStatus.Delivered && this.currentStatus !== DeliveryStatus.PickupFailed) {
            this.currentStatus = DeliveryStatus.AwaitingCourier;
            this.order.markAwaitingCourier();
            this.details = "Очікується призначення кур'єра.";
        }
    }

    /** Лише для класів моделі (Review): у Java доступ у межах пакета. */
    registerReview(review: Review): void {
        requireNonNull(review, 'Відгук не може бути null.');
        if (this.currentStatus !== DeliveryStatus.Delivered || this.order.status !== OrderStatus.Delivered) {
            throw new Error('Відгук дозволено залишити лише після успішної доставки.');
        }
        if (this.registeredReview != null) {
            throw new Error('Для цієї доставки вже залишено відгук.');
        }
        this.registeredReview = review;
    }
}
