import java.util.List;
import java.util.Objects;

/**
 * Результат операції моделі: успіх або відмова з причиною й поясненням українською.
 * Результат читання містить також позиції кошика.
 */
public final class OperationResult {
    private final boolean success;
    private final FailureReason reason;
    private final String message;
    private final List<BasketItem> items;

    private OperationResult(boolean success, FailureReason reason, String message, List<BasketItem> items) {
        this.success = success;
        this.reason = reason;
        this.message = message;
        this.items = List.copyOf(items);
    }

    /** Успішна зміна даних із повідомленням для користувача. */
    public static OperationResult success(String message) {
        return new OperationResult(true, null, message, List.of());
    }

    /** Успішне читання позицій кошика. */
    public static OperationResult listed(List<BasketItem> items) {
        return new OperationResult(true, null, "Позицій у кошику: " + items.size() + ".", items);
    }

    /** Відмова: модель нічого не змінила. */
    public static OperationResult failure(FailureReason reason, String message) {
        return new OperationResult(false, Objects.requireNonNull(reason), message, List.of());
    }

    public boolean isSuccess() {
        return success;
    }

    public FailureReason getReason() {
        return reason;
    }

    public String getMessage() {
        return message;
    }

    public List<BasketItem> getItems() {
        return items;
    }
}
