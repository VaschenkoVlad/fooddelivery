import path from 'node:path';
import express, { type Express, type Request, type Response } from 'express';
import type { FoodDeliveryController } from '../controller/food-delivery-controller.js';
import type { ApiResponse } from '../view/api-response.js';
import type { WebServer } from './web-server.js';

const API = '/api/fooddelivery';
// Тека вебсторінки в корені проєкту: від dist/infrastructure чи src/infrastructure на два рівні вгору
const PUBLIC_DIR = path.join(import.meta.dirname, '..', '..', 'public');
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

type JsonObject = Record<string, unknown>;

/**
 * Реалізація {@link WebServer} на Express (інфраструктура). Єдиний модуль, що використовує
 * вебфреймворк (принцип XIII): оголошує маршрути, перетворює тіло запиту з JSON на
 * значення, передає їх контролеру й записує відповідь вигляду в JSON, а також віддає
 * вебсторінку з теки public. Правил, повідомлень і кодів стану тут немає.
 */
export class ExpressWebServer implements WebServer {

    start(controller: FoodDeliveryController, port: number): Promise<void> {
        const app = this.createApp(controller);
        return new Promise((resolve, reject) => {
            const server = app.listen(port);
            server.once('listening', () => resolve());
            server.once('error', reject);
        });
    }

    /** Налаштований застосунок без запуску: ним користуються start() і тести маршрутів. */
    createApp(controller: FoodDeliveryController): Express {
        const app = express();
        // Тіло читається як текст, щоб некоректний JSON дійшов до моделі як відсутні значення,
        // а не дав відповідь вебфреймворку (так працював JavalinWebServer з Jackson)
        const textBody = express.text({ type: () => true, limit: '1mb' });
        app.use(express.static(PUBLIC_DIR));
        app.get(API, (_req, res) => ExpressWebServer.respond(res, controller.list()));
        app.post(API, textBody, (req, res) => {
            const body = ExpressWebServer.readBody(req);
            ExpressWebServer.respond(res, controller.add(text(body, 'dishName'), integer(body, 'quantity'),
                number(body, 'unitPrice')));
        });
        app.put(API + '/:id', textBody, (req, res) => {
            const body = ExpressWebServer.readBody(req);
            ExpressWebServer.respond(res, controller.update(String(req.params.id), text(body, 'dishName'),
                integer(body, 'quantity'), number(body, 'unitPrice')));
        });
        app.delete(API + '/:id', (req, res) => ExpressWebServer.respond(res, controller.delete(String(req.params.id))));
        return app;
    }

    // Некоректний або порожній JSON дає відсутні значення; правила перевірить модель
    private static readBody(req: Request): JsonObject {
        const raw = typeof req.body === 'string' ? req.body : '';
        try {
            const node: unknown = JSON.parse(raw);
            return node !== null && typeof node === 'object' && !Array.isArray(node) ? node as JsonObject : {};
        } catch {
            return {};
        }
    }

    private static respond(res: Response, response: ApiResponse): void {
        res.status(response.status).json(response.body);
    }
}

// Текст або порожній рядок (Jackson: isTextual() ? asText() : "")
function text(body: JsonObject, field: string): string {
    const value = body[field];
    return typeof value === 'string' ? value : '';
}

// Ціле число в межах int або 0 (Jackson: canConvertToExactIntegral() && canConvertToInt())
function integer(body: JsonObject, field: string): number {
    const value = body[field];
    return typeof value === 'number' && Number.isInteger(value) && value >= INT_MIN && value <= INT_MAX
        ? value + 0 : 0;
}

// Число або 0 (Jackson: isNumber() ? doubleValue() : 0)
function number(body: JsonObject, field: string): number {
    const value = body[field];
    return typeof value === 'number' ? value : 0;
}
