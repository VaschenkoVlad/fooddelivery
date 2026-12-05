import java.util.ArrayList;
import java.util.List;

/**
 * Сценарій класів предметної області Java-версії для порівняння з TypeScript-версією.
 * Компілюється разом із legacy-java/src/main/java (потрібні guice і jakarta.inject-api);
 * його вивід збережено у файлі domain-lifecycle.java.txt, з яким порівнює тест domain-lifecycle.test.ts.
 */
public final class DomainLifecycleCheck {

    /** Підставна реалізація сервісу збереження в пам'яті. */
    static final class MemoryStorage implements BasketItemStorageService {
        private final List<String> orders = new ArrayList<>();
        private final List<BasketItem> items = new ArrayList<>();

        public List<BasketItem> findBasketItems(String orderId) {
            List<BasketItem> found = new ArrayList<>();
            for (int i = 0; i < items.size(); i++) {
                if (orders.get(i).equals(orderId)) {
                    found.add(items.get(i));
                }
            }
            return found;
        }

        public boolean containsBasketItem(String orderId, String dishName) {
            for (BasketItem item : findBasketItems(orderId)) {
                if (item.getDishName().equals(dishName)) {
                    return true;
                }
            }
            return false;
        }

        public void addBasketItem(String orderId, BasketItem item) {
            orders.add(orderId);
            items.add(item);
        }

        public boolean updateBasketItem(String orderId, BasketItem item) {
            return false;
        }

        public boolean deleteBasketItem(String orderId, String dishName) {
            return false;
        }
    }

    private static void state(String label, Order order) {
        System.out.println("[" + label + "] " + order.getStatus().getDisplayName());
    }

    private static void attempt(Runnable action) {
        try {
            action.run();
        } catch (RuntimeException e) {
            System.out.println("! " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        Customer customer = new Customer("C-001", "Олена", "вул. Хрещатик, 1");
        PartnerRestaurant restaurant = new PartnerRestaurant("R-001", "Ресторан «Смак»");
        Courier busy = new Courier("K-001", "Петро", false);
        Courier courier = new Courier("K-002", "Андрій", true);
        System.out.println(customer.getDeliveryStatus());
        System.out.println(restaurant.getDeliveryStatus());
        System.out.println(busy.getDeliveryStatus());
        System.out.println(courier.getDeliveryStatus());

        Order empty = new Order("O-100", customer, restaurant, "18:30", new MemoryStorage());
        empty.submit();
        empty.confirm();
        Order late = new Order("O-101", customer, restaurant, "23:30", new MemoryStorage());
        late.addItem("Узвар", 1);
        late.submit();
        state("O-101", late);

        Order rejected = new Order("O-102", customer, restaurant, "12:00", new MemoryStorage());
        rejected.addItem(new BasketItem("Деруни", 2, 85.5));
        customer.placeOrder(rejected);
        attempt(() -> rejected.reject("  "));
        restaurant.rejectOrder(rejected, "  Немає інгредієнтів  ");
        rejected.cancel();
        state("O-102", rejected);

        Order cancelled = new Order("O-103", customer, restaurant, "12:00", new MemoryStorage());
        cancelled.cancel();
        cancelled.cancel();
        state("O-103", cancelled);

        Order order = new Order("O-001", customer, restaurant, "18:30", new MemoryStorage());
        order.addItem(new BasketItem("Борщ український", 1, 150));
        attempt(() -> order.addItem(new BasketItem("Борщ український", 1, 150)));
        order.startPreparing();
        customer.placeOrder(order);
        order.submit();
        restaurant.confirmOrder(order);
        restaurant.confirmOrder(order);
        order.markReady();
        restaurant.startPreparing(order);
        restaurant.markReady(order);
        restaurant.markReady(order);
        order.cancel();
        state("O-001", order);

        Delivery delivery = new Delivery("D-001", order, new MappingService());
        attempt(() -> new Delivery("D-002", order, new MappingService()));
        delivery.start();
        busy.acceptDelivery(delivery);
        state("O-001", order);
        System.out.println(delivery.getTrackingDetails());
        courier.acceptDelivery(delivery);
        courier.acceptDelivery(delivery);
        delivery.updateStatus("Кур'єр у дорозі");
        delivery.start();
        delivery.start();
        state("O-001", order);
        courier.updateDeliveryStatus("Кур'єр проїжджає міст");
        delivery.reportObstacle("Затор на мосту");
        delivery.complete();
        delivery.updateStatus("InTransit");
        attempt(() -> customer.submitReview(delivery, 5, "Смачно"));
        delivery.complete();
        delivery.complete();
        delivery.reportObstacle("Запізно");
        state("O-001", order);
        System.out.println(delivery.getStatus() + " | " + delivery.getTrackingDetails());
        attempt(() -> customer.submitReview(delivery, 6, "Забагато"));
        Review review = customer.submitReview(delivery, 5, "  Смачно й гаряче  ");
        System.out.println(review.getId() + " | " + review.getRating() + " | " + review.getComment());
        attempt(() -> customer.submitReview(delivery, 4, "Ще раз"));

        Order failed = new Order("O-104", customer, restaurant, "12:00", new MemoryStorage());
        failed.addItem("Вареники", 3);
        customer.placeOrder(failed);
        restaurant.confirmOrder(failed);
        restaurant.startPreparing(failed);
        restaurant.markReady(failed);
        Delivery failedDelivery = new Delivery("D-104", failed, new MappingService());
        failedDelivery.reportObstacle("Ресторан зачинено");
        state("O-104", failed);
        attempt(() -> courier.acceptDelivery(failedDelivery));
        Courier second = new Courier("K-003", "Марія", true);
        second.acceptDelivery(failedDelivery);
        failedDelivery.reportObstacle("Ресторан зачинено");
        state("O-104", failed);
        System.out.println(failedDelivery.getStatus() + " | " + failedDelivery.getTrackingDetails());
        failedDelivery.complete();
        attempt(() -> new Courier("K-004", " ", true));
        attempt(() -> new MappingService().getRouteDetails("", "вул. Хрещатик, 1"));
    }
}
