/** Стан замовлення (docs/state.mmd). */
export enum OrderStatus {
    Draft = 'Draft',
    Submitted = 'Submitted',
    Accepted = 'Accepted',
    Preparing = 'Preparing',
    ReadyForPickup = 'ReadyForPickup',
    AwaitingCourier = 'AwaitingCourier',
    InTransit = 'InTransit',
    Delivered = 'Delivered',
    Rejected = 'Rejected',
    Cancelled = 'Cancelled',
    PickupFailed = 'PickupFailed',
}

const DISPLAY_NAMES: Record<OrderStatus, string> = {
    [OrderStatus.Draft]: 'Чернетка',
    [OrderStatus.Submitted]: 'Подано',
    [OrderStatus.Accepted]: 'Прийнято',
    [OrderStatus.Preparing]: 'Готується',
    [OrderStatus.ReadyForPickup]: 'Готове до забору',
    [OrderStatus.AwaitingCourier]: "Очікує кур'єра",
    [OrderStatus.InTransit]: 'У дорозі',
    [OrderStatus.Delivered]: 'Доставлено',
    [OrderStatus.Rejected]: 'Відхилено',
    [OrderStatus.Cancelled]: 'Скасовано',
    [OrderStatus.PickupFailed]: 'Забір не відбувся',
};

/** Українська назва стану (у Java - метод OrderStatus.getDisplayName()). */
export function orderStatusDisplayName(status: OrderStatus): string {
    return DISPLAY_NAMES[status];
}
