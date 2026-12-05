import java.util.ArrayList;
import java.util.List;

/**
 * Вигляд (MVC), серверна частина: перетворює результат моделі на відповідь із кодом
 * стану HTTP і даними. Єдине місце, де причина відмови стає кодом стану. Не залежить
 * від вебфреймворку, не змінює модель і не містить правил предметної області.
 */
public class FoodDeliveryWebView {

    /** Читання: 200 зі списком позицій або код відмови. */
    public ApiResponse list(String orderId, OperationResult result) {
        if (!result.isSuccess()) {
            return failure(result);
        }
        List<BasketItemRow> rows = new ArrayList<>();
        for (BasketItem item : result.getItems()) {
            rows.add(new BasketItemRow(item.getDishName(), item.getQuantity(), item.getUnitPrice()));
        }
        return new ApiResponse(200, new BasketListBody(orderId, rows));
    }

    /** Додавання: 201 або код відмови. */
    public ApiResponse added(OperationResult result) {
        return message(result, 201);
    }

    /** Виправлення: 200 або код відмови. */
    public ApiResponse updated(OperationResult result) {
        return message(result, 200);
    }

    /** Видалення: 200 або код відмови. */
    public ApiResponse deleted(OperationResult result) {
        return message(result, 200);
    }

    private ApiResponse message(OperationResult result, int successStatus) {
        if (!result.isSuccess()) {
            return failure(result);
        }
        return new ApiResponse(successStatus, new MessageBody(result.getMessage()));
    }

    private ApiResponse failure(OperationResult result) {
        return new ApiResponse(statusOf(result.getReason()), new MessageBody(result.getMessage()));
    }

    private int statusOf(FailureReason reason) {
        return switch (reason) {
            case VALIDATION -> 400;
            case NOT_FOUND -> 404;
            case FORBIDDEN -> 409;
            case STORAGE_ERROR -> 500;
        };
    }
}
