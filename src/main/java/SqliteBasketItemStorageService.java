import com.google.inject.Inject;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Реалізація {@link BasketItemStorageService} на основі SQLite (інфраструктура).
 * Єдиний клас проєкту з SQL-запитами (принцип X конституції). З'єднання з базою
 * даних впроваджує Google Guice через конструктор.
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
            throw new StorageException("не вдалося створити таблицю basket_items", e);
        }
    }

    @Override
    public List<BasketItem> findBasketItems(String orderId) {
        String select = "SELECT dish_name, quantity, unit_price FROM basket_items "
                + "WHERE order_id = ? ORDER BY line_number";
        List<BasketItem> items = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(select)) {
            statement.setString(1, orderId);
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) {
                    items.add(new BasketItem(rows.getString("dish_name"),
                            rows.getInt("quantity"), rows.getDouble("unit_price")));
                }
            }
        } catch (SQLException e) {
            throw new StorageException("не вдалося прочитати позиції кошика", e);
        }
        return items;
    }

    @Override
    public boolean containsBasketItem(String orderId, String dishName) {
        String select = "SELECT 1 FROM basket_items WHERE order_id = ? AND dish_name = ?";
        try (PreparedStatement statement = connection.prepareStatement(select)) {
            statement.setString(1, orderId);
            statement.setString(2, dishName);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next();
            }
        } catch (SQLException e) {
            throw new StorageException("не вдалося перевірити страву «" + dishName + "» у кошику", e);
        }
    }

    @Override
    public void addBasketItem(String orderId, BasketItem item) {
        // Номер нової позиції: на одиницю більший за найбільший номер у кошику замовлення
        String insert = "INSERT INTO basket_items (order_id, line_number, dish_name, quantity, unit_price) "
                + "SELECT ?, COALESCE(MAX(line_number), 0) + 1, ?, ?, ? FROM basket_items WHERE order_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(insert)) {
            statement.setString(1, orderId);
            statement.setString(2, item.getDishName());
            statement.setInt(3, item.getQuantity());
            statement.setDouble(4, item.getUnitPrice());
            statement.setString(5, orderId);
            statement.executeUpdate();
        } catch (SQLException e) {
            throw new StorageException("не вдалося додати позицію «" + item.getDishName() + "»", e);
        }
    }

    @Override
    public boolean updateBasketItem(String orderId, BasketItem item) {
        String update = "UPDATE basket_items SET quantity = ?, unit_price = ? "
                + "WHERE order_id = ? AND dish_name = ?";
        try (PreparedStatement statement = connection.prepareStatement(update)) {
            statement.setInt(1, item.getQuantity());
            statement.setDouble(2, item.getUnitPrice());
            statement.setString(3, orderId);
            statement.setString(4, item.getDishName());
            return statement.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new StorageException("не вдалося змінити позицію «" + item.getDishName() + "»", e);
        }
    }

    @Override
    public boolean deleteBasketItem(String orderId, String dishName) {
        String delete = "DELETE FROM basket_items WHERE order_id = ? AND dish_name = ?";
        try (PreparedStatement statement = connection.prepareStatement(delete)) {
            statement.setString(1, orderId);
            statement.setString(2, dishName);
            return statement.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new StorageException("не вдалося видалити позицію «" + dishName + "»", e);
        }
    }
}
