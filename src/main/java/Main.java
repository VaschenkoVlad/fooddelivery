import com.google.inject.CreationException;
import com.google.inject.Guice;
import com.google.inject.Injector;
import com.google.inject.ProvisionException;
import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

public final class Main {
    private static final Path WEB_PAGE = Path.of("target", "basket-items.html");

    private Main() {
    }

    public static void main(String[] args) {
        // Контейнер Google Guice: прив'язка BasketItemStorageService і з'єднання з SQLite
        Injector injector = Guice.createInjector(new FoodDeliveryModule());
        try {
            demonstrateSuccessfulDelivery(injector);
            demonstrateEmptyBasket(injector);
            demonstrateRestaurantRejection(injector);
            demonstratePickupFailure(injector);
            publishBasketItemsPage(injector);
        } catch (ProvisionException | CreationException e) {
            System.out.println(refusalMessage(e));
        }
    }

    /** Замість оператора new замовлення створює Injector і впроваджує сервіс збереження. */
    private static Order createOrder(Injector injector, String id, Customer customer,
                                     PartnerRestaurant restaurant, String requestedDeliveryTime) {
        Injector orderInjector = injector.createChildInjector(
                new OrderModule(id, customer, restaurant, requestedDeliveryTime));
        return orderInjector.getInstance(Order.class);
    }

    private static void demonstrateSuccessfulDelivery(Injector injector) {
        printScenario("Успішне замовлення");
        Customer customer = new Customer("C-001", "Олена", "вул. Хрещатик, 1");
        PartnerRestaurant restaurant = new PartnerRestaurant("R-001", "Ресторан «Смак»");
        Courier courier = new Courier("D-001", "Андрій", true);
        Order order = createOrder(injector, "O-001", customer, restaurant, "18:30")
                .addItem(new BasketItem("Борщ", 1, 150.0))
                .addItem("Вареники", 2);

        System.out.println("Позиції кошика:");
        for (BasketItem item : order.getItems()) {
            System.out.println(" - " + item.getDishName() + ": " + item.getQuantity()
                    + " шт. × " + item.getUnitPrice() + " грн");
        }
        System.out.println("Обраний час доставки: " + order.getRequestedDeliveryTime() + ".");

        customer.placeOrder(order);
        restaurant.confirmOrder(order);
        restaurant.startPreparing(order);
        restaurant.markReady(order);

        Delivery delivery = new Delivery("DEL-001", order, new MappingService());
        courier.acceptDelivery(delivery);
        delivery.start();
        courier.updateDeliveryStatus("Кур'єр прямує до замовника.");
        delivery.complete();
        customer.submitReview(delivery, 5, "Смачно й доставлено вчасно.");
    }

    private static void demonstrateEmptyBasket(Injector injector) {
        printScenario("Невдалий сценарій: порожній кошик");
        Customer customer = new Customer("C-002", "Марія", "вул. Садова, 5");
        PartnerRestaurant restaurant = new PartnerRestaurant("R-002", "Кафе «Дім»");
        Order order = createOrder(injector, "O-002", customer, restaurant, "19:00");
        customer.placeOrder(order);
        System.out.println("Поточний стан замовлення: " + order.getStatus().getDisplayName() + ".");
    }

    private static void demonstrateRestaurantRejection(Injector injector) {
        printScenario("Невдалий сценарій: відхилення рестораном");
        Customer customer = new Customer("C-003", "Іван", "вул. Шевченка, 10");
        PartnerRestaurant restaurant = new PartnerRestaurant("R-003", "Піцерія «Вогонь»");
        Order order = createOrder(injector, "O-003", customer, restaurant, "20:15")
                .addItem(new BasketItem("Піца", 1, 280.0));
        customer.placeOrder(order);
        restaurant.rejectOrder(order, "Страва тимчасово недоступна.");
        System.out.println("Поточний стан замовлення: " + order.getStatus().getDisplayName() + ".");
    }

    private static void demonstratePickupFailure(Injector injector) {
        printScenario("Невдалий сценарій: кур'єр не може забрати замовлення");
        Customer customer = new Customer("C-004", "Оксана", "вул. Польова, 8");
        PartnerRestaurant restaurant = new PartnerRestaurant("R-004", "Кухня «Ранок»");
        Courier courier = new Courier("D-004", "Петро", true);
        Order order = createOrder(injector, "O-004", customer, restaurant, "21:00")
                .addItem(new BasketItem("Суп", 1, 120.0));
        customer.placeOrder(order);
        restaurant.confirmOrder(order);
        restaurant.startPreparing(order);
        restaurant.markReady(order);

        Delivery delivery = new Delivery("DEL-004", order, new MappingService());
        courier.acceptDelivery(delivery);
        delivery.reportObstacle("Транспорт кур'єра несправний");
        System.out.println("Поточний стан замовлення: " + order.getStatus().getDisplayName() + ".");
    }

    /** Читає збережені позиції через інтерфейс сервісу й записує вебсторінку в target. */
    private static void publishBasketItemsPage(Injector injector) {
        printScenario("Збережені позиції кошика");
        BasketItemStorageService storage = injector.getInstance(BasketItemStorageService.class);
        Map<String, List<BasketItem>> itemsByOrder = storage.findBasketItemsByOrder();
        int count = itemsByOrder.values().stream().mapToInt(List::size).sum();
        System.out.println("З бази даних прочитано позицій кошика: " + count + ".");
        try {
            new BasketItemsWebPage().write(itemsByOrder, WEB_PAGE);
            System.out.println("Вебсторінку збережено: target/basket-items.html");
        } catch (IOException e) {
            System.out.println("Відмова: не вдалося записати вебсторінку target/basket-items.html - "
                    + e.getMessage());
        }
    }

    /** Повертає повідомлення «Відмова: …» з ланцюжка причин помилки Google Guice. */
    private static String refusalMessage(RuntimeException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause.getMessage() != null && cause.getMessage().startsWith("Відмова:")) {
                return cause.getMessage();
            }
        }
        return "Відмова: " + error.getMessage();
    }

    private static void printScenario(String title) {
        System.out.println();
        System.out.println("=== " + title + " ===");
    }
}
