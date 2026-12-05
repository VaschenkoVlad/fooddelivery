import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.MissingNode;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.staticfiles.Location;

/**
 * Реалізація {@link WebServer} на Javalin (інфраструктура). Єдиний клас, що використовує
 * Javalin і Jackson (принцип XIII): оголошує маршрути, перетворює тіло запиту з JSON на
 * значення, передає їх контролеру й записує відповідь вигляду в JSON, а також віддає
 * вебсторінку з теки ресурсів public. Правил, повідомлень і кодів стану тут немає.
 */
public class JavalinWebServer implements WebServer {
    private static final String API = "/api/fooddelivery";

    private final ObjectMapper json = new ObjectMapper();

    @Override
    public void start(FoodDeliveryController controller, int port) {
        Javalin app = Javalin.create(config -> config.staticFiles.add("/public", Location.CLASSPATH));
        app.get(API, ctx -> respond(ctx, controller.list()));
        app.post(API, ctx -> {
            JsonNode body = readBody(ctx);
            respond(ctx, controller.add(text(body, "dishName"), integer(body, "quantity"),
                    number(body, "unitPrice")));
        });
        app.put(API + "/{id}", ctx -> {
            JsonNode body = readBody(ctx);
            respond(ctx, controller.update(ctx.pathParam("id"), text(body, "dishName"),
                    integer(body, "quantity"), number(body, "unitPrice")));
        });
        app.delete(API + "/{id}", ctx -> respond(ctx, controller.delete(ctx.pathParam("id"))));
        app.start(port);
    }

    // Некоректний або порожній JSON дає відсутні значення; правила перевірить модель
    private JsonNode readBody(Context ctx) {
        try {
            JsonNode node = json.readTree(ctx.body());
            return node == null ? MissingNode.getInstance() : node;
        } catch (Exception e) {
            return MissingNode.getInstance();
        }
    }

    private static String text(JsonNode body, String field) {
        JsonNode value = body.path(field);
        return value.isTextual() ? value.asText() : "";
    }

    private static int integer(JsonNode body, String field) {
        JsonNode value = body.path(field);
        return value.canConvertToExactIntegral() && value.canConvertToInt() ? value.intValue() : 0;
    }

    private static double number(JsonNode body, String field) {
        JsonNode value = body.path(field);
        return value.isNumber() ? value.doubleValue() : 0;
    }

    private static void respond(Context ctx, ApiResponse response) {
        ctx.status(response.status()).json(response.body());
    }
}
