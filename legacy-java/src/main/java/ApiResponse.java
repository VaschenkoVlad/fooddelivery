/**
 * Відповідь вигляду (view): код стану HTTP і дані, які вебсервер записує в JSON.
 */
public record ApiResponse(int status, Object body) {
}
