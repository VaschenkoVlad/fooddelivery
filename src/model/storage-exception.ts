/**
 * Виняток моделі: реалізація сервісу збереження кидає його, коли не вдалося
 * прочитати чи змінити дані. Order перетворює його на відмову STORAGE_ERROR.
 */
export class StorageException extends Error {
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = 'StorageException';
    }
}
