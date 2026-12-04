import java.util.List;
import java.util.Map;

/**
 * Сервіс збереження позицій кошика (частин композиції Order — BasketItem).
 * Методи названо мовою предметної області; SQL-запити розташовано лише
 * в реалізації (принцип X конституції). Замовлення залежить тільки від цієї
 * абстракції (принцип IX — інверсія залежностей).
 */
public interface BasketItemStorageService {

    /**
     * Зберігає позицію кошика замовлення. Якщо позиція з таким номером
     * для замовлення вже існує, оновлює її значення.
     */
    void saveBasketItem(String orderId, int lineNumber, BasketItem item);

    /**
     * Повертає збережені позиції кошика, згруповані за ідентифікатором замовлення
     * і впорядковані за номером позиції.
     */
    Map<String, List<BasketItem>> findBasketItemsByOrder();
}
