import java.util.List;

/**
 * Сервіс збереження позицій кошика (частин композиції Order — BasketItem).
 * Належить до моделі: методи названо мовою предметної області, а SQL-запити
 * розташовано лише в реалізації (принцип X конституції). Замовлення залежить
 * тільки від цієї абстракції (принцип IX — інверсія залежностей).
 * Якщо дані не вдалося прочитати чи змінити, реалізація кидає StorageException.
 */
public interface BasketItemStorageService {

    /** Повертає позиції кошика замовлення в порядку їх додавання. */
    List<BasketItem> findBasketItems(String orderId);

    /** Перевіряє, чи є страва з такою назвою в кошику замовлення. */
    boolean containsBasketItem(String orderId, String dishName);

    /** Додає позицію в кінець кошика замовлення. */
    void addBasketItem(String orderId, BasketItem item);

    /**
     * Записує нові кількість і ціну позиції з назвою item.getDishName().
     * Повертає false, якщо такої позиції в кошику немає.
     */
    boolean updateBasketItem(String orderId, BasketItem item);

    /** Видаляє позицію з кошика; повертає false, якщо такої позиції немає. */
    boolean deleteBasketItem(String orderId, String dishName);
}
