import com.google.inject.AbstractModule;
import com.google.inject.name.Names;

/**
 * Модуль Google Guice одного замовлення: передає Injector значення конструктора
 * Order (ідентифікатор, замовника, ресторан і час доставки). Служб не прив'язує:
 * сервіс збереження дочірній Injector успадковує від FoodDeliveryModule.
 */
public final class OrderModule extends AbstractModule {
    private final String orderId;
    private final Customer customer;
    private final PartnerRestaurant restaurant;
    private final String requestedDeliveryTime;

    public OrderModule(String orderId, Customer customer, PartnerRestaurant restaurant,
                       String requestedDeliveryTime) {
        this.orderId = orderId;
        this.customer = customer;
        this.restaurant = restaurant;
        this.requestedDeliveryTime = requestedDeliveryTime;
    }

    @Override
    protected void configure() {
        bindConstant().annotatedWith(Names.named("orderId")).to(orderId);
        bind(Customer.class).toInstance(customer);
        bind(PartnerRestaurant.class).toInstance(restaurant);
        bindConstant().annotatedWith(Names.named("requestedDeliveryTime")).to(requestedDeliveryTime);
    }
}
