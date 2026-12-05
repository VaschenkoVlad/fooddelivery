import com.google.inject.Inject;
import com.google.inject.name.Named;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class Order {
    private static final Pattern TIME_PATTERN = Pattern.compile("([01]\\d|2[0-3]):([0-5]\\d)");
    private static final double DEFAULT_UNIT_PRICE = 100.0;

    private final String id;
    private final Customer customer;
    private final PartnerRestaurant restaurant;
    private final String requestedDeliveryTime;
    private final List<BasketItem> items = new ArrayList<>();
    private OrderStatus status = OrderStatus.Draft;
    private Delivery delivery;
    // Залежність від абстракції сервісу збереження; впроваджується через конструктор
    private final BasketItemStorageService basketItemStorage;

    @Inject
    public Order(@Named("orderId") String id, Customer customer, PartnerRestaurant restaurant,
                 @Named("requestedDeliveryTime") String requestedDeliveryTime,
                 BasketItemStorageService basketItemStorage) {
        this.id = DeliveryParticipant.requireText(id, "Ідентифікатор замовлення");
        this.customer = Objects.requireNonNull(customer, "Замовник не може бути null.");
        this.restaurant = Objects.requireNonNull(restaurant, "Ресторан не може бути null.");
        this.requestedDeliveryTime = requestedDeliveryTime;
        this.basketItemStorage = Objects.requireNonNull(basketItemStorage,
                "Сервіс збереження позицій кошика не може бути null.");
    }

    /** Метод задач 002–003: додає позицію за тими самими правилами, що й вебінтерфейс. */
    public Order addItem(BasketItem item) {
        OperationResult result = addBasketItem(item);
        if (!result.isSuccess()) {
            throw new IllegalStateException(result.getMessage());
        }
        return this;
    }

    /** Читання: повертає позиції кошика, збережені в базі даних. */
    public OperationResult listBasketItems() {
        try {
            syncItems();
            return OperationResult.listed(items);
        } catch (StorageException e) {
            return storageFailure(e);
        }
    }

    /** Додавання: R5 (стан «Чернетка») → R4 (страва не повторюється). R1–R3 перевірив конструктор BasketItem. */
    public OperationResult addBasketItem(BasketItem item) {
        Objects.requireNonNull(item, "Позиція кошика не може бути null.");
        if (status != OrderStatus.Draft) {
            return changeForbidden();
        }
        try {
            if (basketItemStorage.containsBasketItem(id, item.getDishName())) {
                return OperationResult.failure(FailureReason.VALIDATION, "Страва «" + item.getDishName()
                        + "» уже є в кошику. Змініть кількість наявної позиції.");
            }
            // Ціле композиції передає частину на збереження через інтерфейс сервісу
            basketItemStorage.addBasketItem(id, item);
            syncItems();
            return OperationResult.success("Позицію «" + item.getDishName()
                    + "» додано до кошика замовлення " + id + ".");
        } catch (StorageException e) {
            return storageFailure(e);
        }
    }

    /** Виправлення: R5 → R6 (позиція існує) → R7 (назву не змінено); змінюються кількість і ціна. */
    public OperationResult updateBasketItem(String dishName, BasketItem item) {
        Objects.requireNonNull(item, "Позиція кошика не може бути null.");
        if (status != OrderStatus.Draft) {
            return changeForbidden();
        }
        String name = dishName == null ? "" : dishName.trim();
        try {
            if (!basketItemStorage.containsBasketItem(id, name)) {
                return notFound(name);
            }
            if (!item.getDishName().equals(name)) {
                return OperationResult.failure(FailureReason.VALIDATION, "Назву страви змінювати не можна: у запиті «"
                        + item.getDishName() + "», а позиція «" + name + "». Видаліть позицію й додайте нову.");
            }
            basketItemStorage.updateBasketItem(id, item);
            syncItems();
            return OperationResult.success(String.format(Locale.ROOT, "Позицію «%s» змінено: %d шт. × %.2f грн.",
                    name, item.getQuantity(), item.getUnitPrice()));
        } catch (StorageException e) {
            return storageFailure(e);
        }
    }

    /** Видалення: R5 → R6; інших даних позиція не має, номери решти позицій не змінюються. */
    public OperationResult deleteBasketItem(String dishName) {
        if (status != OrderStatus.Draft) {
            return changeForbidden();
        }
        String name = dishName == null ? "" : dishName.trim();
        try {
            if (!basketItemStorage.deleteBasketItem(id, name)) {
                return notFound(name);
            }
            syncItems();
            return OperationResult.success("Позицію «" + name + "» видалено з кошика замовлення " + id + ".");
        } catch (StorageException e) {
            return storageFailure(e);
        }
    }

    // Джерело даних - база даних, колекція items повторює збережені позиції замовлення
    private void syncItems() {
        List<BasketItem> stored = basketItemStorage.findBasketItems(id);
        items.clear();
        items.addAll(stored);
    }

    private OperationResult changeForbidden() {
        return OperationResult.failure(FailureReason.FORBIDDEN, "Змінювати кошик можна лише для замовлення у стані «"
                + OrderStatus.Draft.getDisplayName() + "». Поточний стан: " + status.getDisplayName() + ".");
    }

    private OperationResult notFound(String dishName) {
        return OperationResult.failure(FailureReason.NOT_FOUND,
                "Позиції «" + dishName + "» немає в кошику замовлення " + id + ".");
    }

    private OperationResult storageFailure(StorageException e) {
        return OperationResult.failure(FailureReason.STORAGE_ERROR, "Відмова бази даних: " + e.getMessage() + ".");
    }

    public Order addItem(String dishName, int quantity) {
        return addItem(new BasketItem(dishName, quantity, DEFAULT_UNIT_PRICE));
    }

    public void submit() {
        if (status != OrderStatus.Draft) {
            System.out.println("Замовлення не можна подати зі стану " + status.getDisplayName() + ".");
            return;
        }
        if (items.isEmpty()) {
            System.out.println("Не вдалося оформити замовлення: кошик порожній.");
            return;
        }
        if (!isAvailableDeliveryTime(requestedDeliveryTime)) {
            System.out.println("Не вдалося оформити замовлення: час доставки має бути від 10:00 до 22:00 у форматі HH:mm.");
            return;
        }
        status = OrderStatus.Submitted;
        System.out.println("Замовлення " + id + " подано на розгляд ресторану.");
    }

    public void confirm() {
        if (status == OrderStatus.Accepted) {
            System.out.println("Повторне підтвердження проігноровано; замовлення вже прийняте.");
            return;
        }
        if (status != OrderStatus.Submitted) {
            System.out.println("Замовлення можна підтвердити лише після подання.");
            return;
        }
        status = OrderStatus.Accepted;
        System.out.println("Ресторан підтвердив замовлення " + id + ".");
    }

    public void startPreparing() {
        if (status != OrderStatus.Accepted) {
            System.out.println("Приготування можна почати лише для прийнятого замовлення.");
            return;
        }
        status = OrderStatus.Preparing;
        System.out.println("Ресторан почав готувати замовлення.");
    }

    public void markReady() {
        if (status == OrderStatus.ReadyForPickup) {
            System.out.println("Повторне повідомлення про готовність проігноровано.");
            return;
        }
        if (status != OrderStatus.Preparing) {
            System.out.println("Готовим можна позначити лише замовлення, яке готують.");
            return;
        }
        status = OrderStatus.ReadyForPickup;
        System.out.println("Замовлення готове до забору кур'єром.");
    }

    public void reject(String reason) {
        String rejectionReason = DeliveryParticipant.requireText(reason, "Причина відхилення");
        if (status != OrderStatus.Submitted) {
            System.out.println("Відхилити можна лише подане замовлення.");
            return;
        }
        status = OrderStatus.Rejected;
        System.out.println("Ресторан відхилив замовлення: " + rejectionReason);
    }

    public void cancel() {
        if (status == OrderStatus.Cancelled) {
            return;
        }
        if (status != OrderStatus.Draft && status != OrderStatus.Submitted) {
            System.out.println("Замовлення вже не можна скасувати.");
            return;
        }
        status = OrderStatus.Cancelled;
        System.out.println("Замовлення скасовано.");
    }

    public OrderStatus getStatus() {
        return status;
    }

    public List<BasketItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public Customer getCustomer() {
        return customer;
    }

    public PartnerRestaurant getRestaurant() {
        return restaurant;
    }

    public String getRequestedDeliveryTime() {
        return requestedDeliveryTime;
    }

    public Delivery getDelivery() {
        return delivery;
    }

    public String getId() {
        return id;
    }

    private static boolean isAvailableDeliveryTime(String time) {
        if (time == null) {
            return false;
        }
        Matcher matcher = TIME_PATTERN.matcher(time);
        if (!matcher.matches()) {
            return false;
        }
        int hour = Integer.parseInt(matcher.group(1));
        int minute = Integer.parseInt(matcher.group(2));
        int minutesSinceMidnight = hour * 60 + minute;
        return minutesSinceMidnight >= 10 * 60 && minutesSinceMidnight <= 22 * 60;
    }

    void markAwaitingCourier() {
        if (status == OrderStatus.ReadyForPickup) {
            status = OrderStatus.AwaitingCourier;
        }
    }

    void markInTransit() {
        if (status == OrderStatus.ReadyForPickup || status == OrderStatus.AwaitingCourier) {
            status = OrderStatus.InTransit;
        }
    }

    void markPickupFailed() {
        if (status == OrderStatus.ReadyForPickup || status == OrderStatus.AwaitingCourier) {
            status = OrderStatus.PickupFailed;
        }
    }

    void markDelivered() {
        if (status == OrderStatus.InTransit) {
            status = OrderStatus.Delivered;
        }
    }

    void attachDelivery(Delivery newDelivery) {
        Objects.requireNonNull(newDelivery, "Доставка не може бути null.");
        if (delivery != null) {
            throw new IllegalStateException("Для замовлення вже створено доставку.");
        }
        delivery = newDelivery;
    }
}
