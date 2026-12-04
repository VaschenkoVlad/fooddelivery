import com.google.inject.Inject;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Реалізація {@link BasketItemStorageService} на основі SQLite. Єдиний клас
 * проєкту з SQL-запитами (принцип X конституції). З'єднання з базою даних
 * впроваджує Google Guice через конструктор.
 */
public final class SqliteBasketItemStorageService implements BasketItemStorageService {
    private final Connection connection;

    @Inject
    public SqliteBasketItemStorageService(Connection connection) {
        this.connection = Objects.requireNonNull(connection, "З'єднання з базою даних не може бути null.");
        createTableIfMissing();
    }

    private void createTableIfMissing() {
        String ddl = "CREATE TABLE IF NOT EXISTS basket_items ("
                + "order_id TEXT NOT NULL, "
                + "line_number INTEGER NOT NULL, "
                + "dish_name TEXT NOT NULL, "
                + "quantity INTEGER NOT NULL CHECK (quantity > 0), "
                + "unit_price REAL NOT NULL CHECK (unit_price > 0), "
                + "PRIMARY KEY (order_id, line_number))";
        try (Statement statement = connection.createStatement()) {
            statement.execute(ddl);
        } catch (SQLException e) {
            System.out.println("Відмова: не вдалося створити таблицю basket_items у SQLite - " + e.getMessage());
        }
    }

    @Override
    public void saveBasketItem(String orderId, int lineNumber, BasketItem item) {
        String upsert = "INSERT INTO basket_items (order_id, line_number, dish_name, quantity, unit_price) "
                + "VALUES (?, ?, ?, ?, ?) "
                + "ON CONFLICT(order_id, line_number) DO UPDATE SET "
                + "dish_name = excluded.dish_name, quantity = excluded.quantity, unit_price = excluded.unit_price";
        try (PreparedStatement statement = connection.prepareStatement(upsert)) {
            statement.setString(1, orderId);
            statement.setInt(2, lineNumber);
            statement.setString(3, item.getDishName());
            statement.setInt(4, item.getQuantity());
            statement.setDouble(5, item.getUnitPrice());
            statement.executeUpdate();
        } catch (SQLException e) {
            System.out.println("Відмова: не вдалося зберегти позицію " + lineNumber + " замовлення "
                    + orderId + " у SQLite - " + e.getMessage());
        }
    }

    @Override
    public Map<String, List<BasketItem>> findBasketItemsByOrder() {
        Map<String, List<BasketItem>> itemsByOrder = new LinkedHashMap<>();
        String select = "SELECT order_id, dish_name, quantity, unit_price FROM basket_items "
                + "ORDER BY order_id, line_number";
        try (Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery(select)) {
            while (rows.next()) {
                BasketItem item = new BasketItem(rows.getString("dish_name"),
                        rows.getInt("quantity"), rows.getDouble("unit_price"));
                itemsByOrder.computeIfAbsent(rows.getString("order_id"), id -> new ArrayList<>()).add(item);
            }
        } catch (SQLException e) {
            System.out.println("Відмова: не вдалося прочитати позиції кошика з SQLite - " + e.getMessage());
            return new LinkedHashMap<>();
        }
        return itemsByOrder;
    }
}
