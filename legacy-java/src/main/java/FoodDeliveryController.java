import java.util.Objects;

/**
 * Контролер (MVC): отримує від вебсервера значення запиту, викликає модель Order і
 * передає її результат вигляду. Не містить SQL-запитів, не звертається до бази даних
 * і не залежить від вебфреймворку. Правила перевіряє модель: якщо конструктор
 * BasketItem відмовив (R1–R3), контролер лише передає цю відмову вигляду.
 */
public class FoodDeliveryController {
    private final Order order;
    private final FoodDeliveryWebView view;

    public FoodDeliveryController(Order order, FoodDeliveryWebView view) {
        this.order = Objects.requireNonNull(order, "Замовлення не може бути null.");
        this.view = Objects.requireNonNull(view, "Вигляд не може бути null.");
    }

    /** GET: усі позиції кошика замовлення. */
    public ApiResponse list() {
        return view.list(order.getId(), order.listBasketItems());
    }

    /** POST: нова позиція кошика. */
    public ApiResponse add(String dishName, int quantity, double unitPrice) {
        BasketItem item;
        try {
            item = new BasketItem(dishName, quantity, unitPrice);
        } catch (IllegalArgumentException e) {
            return view.added(OperationResult.failure(FailureReason.VALIDATION, e.getMessage()));
        }
        return view.added(order.addBasketItem(item));
    }

    /** PUT: нові кількість і ціна позиції id (назва страви). */
    public ApiResponse update(String id, String dishName, int quantity, double unitPrice) {
        BasketItem item;
        try {
            item = new BasketItem(dishName, quantity, unitPrice);
        } catch (IllegalArgumentException e) {
            return view.updated(OperationResult.failure(FailureReason.VALIDATION, e.getMessage()));
        }
        return view.updated(order.updateBasketItem(id, item));
    }

    /** DELETE: видалення позиції id (назва страви). */
    public ApiResponse delete(String id) {
        return view.deleted(order.deleteBasketItem(id));
    }
}
