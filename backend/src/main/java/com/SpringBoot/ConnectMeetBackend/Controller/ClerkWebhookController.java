
package com.SpringBoot.ConnectMeetBackend.Controller;
import com.SpringBoot.ConnectMeetBackend.Service.ClerkWebhookService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestBody;
import java.util.Map;
@RestController
@RequestMapping("/api/clerk")
public class ClerkWebhookController {
    private final ClerkWebhookService clerkWebhookService;
    public ClerkWebhookController(ClerkWebhookService clerkWebhookService) {
        this.clerkWebhookService = clerkWebhookService;
    }
    @PostMapping
    public ResponseEntity<Map<String, Object>> handleWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "svix-id", required = false) String webhookId,
            @RequestHeader(value = "svix-timestamp", required = false) String webhookTimestamp,
            @RequestHeader(value = "svix-signature", required = false) String webhookSignature) {
        try {
            Map<String, Object> response = clerkWebhookService.handleWebhook(
                    payload, webhookId, webhookTimestamp, webhookSignature);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException error) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", error.getMessage()));
        } catch (IllegalStateException error) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", error.getMessage()));
        } catch (Exception error) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", "Webhook event processing failed"));
        }
    }
}
