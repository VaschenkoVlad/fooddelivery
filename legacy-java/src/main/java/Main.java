import com.google.inject.CreationException;
import com.google.inject.Guice;
import com.google.inject.Injector;
import com.google.inject.ProvisionException;

/**
 * Запуск вебінтерфейсу кошика замовлення: Main отримує модель з Injector,
 * створює вигляд і контролер та запускає вебсервер. Консольних сценаріїв немає.
 */
public final class Main {
    private static final int PORT = 8080;

    private Main() {
    }

    public static void main(String[] args) {
        try {
            // Контейнер Google Guice: прив'язки BasketItemStorageService, WebServer і з'єднання з SQLite
            Injector injector = Guice.createInjector(new FoodDeliveryModule());

            // Модель: замовлення O-001 у стані «Чернетка» з Injector, а не через new
            Customer customer = new Customer("C-001", "Олена", "вул. Хрещатик, 1");
            PartnerRestaurant restaurant = new PartnerRestaurant("R-001", "Ресторан «Смак»");
            Order order = createOrder(injector, "O-001", customer, restaurant, "18:30");

            // Контролер отримує модель і вигляд через конструктор
            FoodDeliveryController controller = new FoodDeliveryController(order, new FoodDeliveryWebView());

            // Вебсервер належить до інфраструктури: Main знає лише інтерфейс WebServer
            WebServer server = injector.getInstance(WebServer.class);
            startServer(server, controller);
        } catch (ProvisionException | CreationException e) {
            System.out.println(refusalMessage(e));
            System.exit(1);
        }
    }

    /** Замість оператора new замовлення створює Injector і впроваджує сервіс збереження. */
    private static Order createOrder(Injector injector, String id, Customer customer,
                                     PartnerRestaurant restaurant, String requestedDeliveryTime) {
        Injector orderInjector = injector.createChildInjector(
                new OrderModule(id, customer, restaurant, requestedDeliveryTime));
        return orderInjector.getInstance(Order.class);
    }

    private static void startServer(WebServer server, FoodDeliveryController controller) {
        try {
            server.start(controller, PORT);
        } catch (RuntimeException e) {
            System.out.println("Відмова: не вдалося запустити вебсервер на порту " + PORT
                    + " (можливо, порт зайнятий іншою програмою).");
            System.exit(1);
        }
        System.out.println("Вебсервер запущено: http://localhost:" + PORT);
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
}
