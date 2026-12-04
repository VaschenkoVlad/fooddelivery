import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Формує статичну вебсторінку з таблицею позицій кошика, вже прочитаних
 * з бази даних. SQL-запитів і JDBC не використовує (принцип X конституції).
 */
public final class BasketItemsWebPage {

    public void write(Map<String, List<BasketItem>> itemsByOrder, Path file) throws IOException {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html>\n")
                .append("<html lang=\"uk\">\n<head>\n<meta charset=\"UTF-8\">\n")
                .append("<title>Позиції кошика з бази даних</title>\n")
                .append("<style>body{font-family:sans-serif;margin:24px}")
                .append("table{border-collapse:collapse}th,td{border:1px solid #999;padding:4px 10px}")
                .append("th{background:#eee}td.num{text-align:right}</style>\n")
                .append("</head>\n<body>\n<h1>Позиції кошика з бази даних</h1>\n<table>\n")
                .append("<tr><th>Замовлення</th><th>№ позиції</th><th>Страва</th><th>Кількість</th>")
                .append("<th>Ціна одиниці, грн</th><th>Сума, грн</th></tr>\n");
        if (itemsByOrder.isEmpty()) {
            html.append("<tr><td colspan=\"6\">Збережених позицій немає</td></tr>\n");
        }
        for (Map.Entry<String, List<BasketItem>> entry : itemsByOrder.entrySet()) {
            List<BasketItem> items = entry.getValue();
            for (int i = 0; i < items.size(); i++) {
                BasketItem item = items.get(i);
                html.append("<tr><td>").append(escape(entry.getKey())).append("</td>")
                        .append("<td class=\"num\">").append(i + 1).append("</td>")
                        .append("<td>").append(escape(item.getDishName())).append("</td>")
                        .append("<td class=\"num\">").append(item.getQuantity()).append("</td>")
                        .append("<td class=\"num\">").append(money(item.getUnitPrice())).append("</td>")
                        .append("<td class=\"num\">").append(money(item.getUnitPrice() * item.getQuantity()))
                        .append("</td></tr>\n");
            }
        }
        html.append("</table>\n</body>\n</html>\n");
        Files.createDirectories(file.toAbsolutePath().getParent());
        Files.writeString(file, html, StandardCharsets.UTF_8);
    }

    private static String money(double value) {
        return String.format(Locale.ROOT, "%.2f", value);
    }

    private static String escape(String text) {
        return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
