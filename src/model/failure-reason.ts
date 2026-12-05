/**
 * Причина відмови моделі. Кодів стану HTTP модель не знає: їх за цією причиною
 * обирає вигляд FoodDeliveryWebView.
 */
export enum FailureReason {
    /** Дані не пройшли перевірку (правила R1–R4, R7). */
    VALIDATION = 'VALIDATION',
    /** Позиції немає в кошику замовлення (правило R6). */
    NOT_FOUND = 'NOT_FOUND',
    /** Зміна заборонена станом замовлення (правило R5). */
    FORBIDDEN = 'FORBIDDEN',
    /** Базу даних не вдалося прочитати чи змінити. */
    STORAGE_ERROR = 'STORAGE_ERROR',
}
