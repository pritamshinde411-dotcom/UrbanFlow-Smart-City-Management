import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * UrbanFlow municipal workflow service.
 * Applies simple department work-order status rules for the local demo.
 */
public class MunicipalWorkflowService {
    private static final int PORT = 5002;

    private static String readBody(HttpExchange exchange) throws IOException {
        return new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private static String value(String json, String key) {
        Matcher matcher = Pattern.compile("\\\"" + Pattern.quote(key) + "\\\"\\s*:\\s*\\\"([^\\\"]*)\\\"").matcher(json);
        return matcher.find() ? matcher.group(1) : "";
    }

    private static void respond(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    private static boolean allowed(String current, String next) {
        if (next.equals("Assigned")) return current.equals("Pending") || current.equals("In Progress");
        if (next.equals("In Progress")) return current.equals("Pending") || current.equals("Assigned");
        if (next.equals("Resolved")) return current.equals("In Progress") || current.equals("Assigned");
        return false;
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", PORT), 0);
        server.createContext("/health", exchange -> respond(exchange, 200,
            "{\"status\":\"online\",\"service\":\"urbanflow-java-workflow\"}"));
        server.createContext("/workflow/transition", exchange -> {
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                respond(exchange, 405, "{\"error\":\"POST required\"}"); return;
            }
            String input = readBody(exchange);
            String current = value(input, "currentStatus");
            String next = value(input, "nextStatus");
            if (next.isBlank()) { respond(exchange, 400, "{\"message\":\"nextStatus is required\"}"); return; }
            if (!allowed(current, next)) {
                respond(exchange, 409, "{\"message\":\"This work-order status transition is not allowed.\",\"currentStatus\":\"" + current + "\"}");
                return;
            }
            respond(exchange, 200, "{\"ok\":true,\"status\":\"" + next + "\",\"policy\":\"municipal-workflow-v1\"}");
        });
        server.createContext("/compliance/snapshot", exchange -> respond(exchange, 200,
            "{\"service\":\"Municipal Workflow\",\"policyVersion\":\"1.0\",\"checks\":[{\"name\":\"Work-order status validation\",\"status\":\"Active\"},{\"name\":\"Department assignment audit\",\"status\":\"Active\"},{\"name\":\"Demo data boundary\",\"status\":\"Active\"}],\"note\":\"Demo workflow controls; not a statutory compliance certification.\"}"));
        System.out.println("UrbanFlow Java workflow service running at http://127.0.0.1:" + PORT);
        server.start();
    }
}
