import com.google.inject.AbstractModule;
import com.google.inject.Provides;
import com.google.inject.Singleton;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Модуль Google Guice (інфраструктура): прив'язує інтерфейс сервісу збереження позицій
 * кошика до реалізації на SQLite, інтерфейс вебсервера до реалізації на Javalin і надає
 * з'єднання з файлом бази даних у теці target. Класи предметної області (Order) тут
 * не прив'язуються як Singleton: Singleton лише для інфраструктури.
 */
public final class FoodDeliveryModule extends AbstractModule {
    static final String DATABASE_URL = "jdbc:sqlite:target/fooddelivery.db";

    @Override
    protected void configure() {
        // Інверсія залежностей: Order знає лише інтерфейс, а реалізацію обирає модуль
        bind(BasketItemStorageService.class).to(SqliteBasketItemStorageService.class).in(Singleton.class);
        // Main знає лише інтерфейс вебсервера; заміна Javalin змінює тільки цей рядок
        bind(WebServer.class).to(JavalinWebServer.class).in(Singleton.class);
    }

    /** З'єднання неможливо отримати прив'язкою, тому його створює метод @Provides. */
    @Provides
    @Singleton
    Connection provideConnection() {
        try {
            Files.createDirectories(Path.of("target"));
            return DriverManager.getConnection(DATABASE_URL);
        } catch (IOException | SQLException e) {
            throw new IllegalStateException("Відмова: не вдалося відкрити з'єднання з базою даних "
                    + "target/fooddelivery.db - " + e.getMessage(), e);
        }
    }
}
