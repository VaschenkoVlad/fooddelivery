import type { FoodDeliveryController } from '../controller/food-delivery-controller.js';

/**
 * Інтерфейс вебсервера (інфраструктура). Ним користується лише корінь композиції;
 * типів вебфреймворку тут немає, тому заміна Express зачіпає лише реалізацію й main.ts.
 */
export interface WebServer {

    /**
     * Оголошує маршрути /api/fooddelivery, які передають запити контролеру,
     * налаштовує віддавання вебсторінки й запускає вебсервер на вказаному порту.
     * Promise виконується, коли сервер слухає порт, і відхиляється, якщо порт зайнятий.
     */
    start(controller: FoodDeliveryController, port: number): Promise<void>;
}
