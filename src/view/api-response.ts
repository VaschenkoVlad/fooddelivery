/**
 * Відповідь вигляду (view): код стану HTTP і дані, які вебсервер записує в JSON.
 */
export class ApiResponse {
    constructor(readonly status: number, readonly body: object) {
    }
}
