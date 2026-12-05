/**
 * Неперевірюваний виняток моделі: реалізація сервісу збереження кидає його,
 * коли не вдалося прочитати чи змінити дані. Order перетворює його на відмову STORAGE_ERROR.
 */
public class StorageException extends RuntimeException {
    public StorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
