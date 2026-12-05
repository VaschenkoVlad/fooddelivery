import java.util.List;

/**
 * Дані відповіді на читання (view): ідентифікатор замовлення й рядки таблиці.
 */
public record BasketListBody(String orderId, List<BasketItemRow> items) {
}
