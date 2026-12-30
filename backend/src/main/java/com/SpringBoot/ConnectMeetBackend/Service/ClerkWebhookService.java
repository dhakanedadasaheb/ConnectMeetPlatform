
package com.SpringBoot.ConnectMeetBackend.Service;

import com.SpringBoot.ConnectMeetBackend.Entity.User;
import com.SpringBoot.ConnectMeetBackend.Repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
public class ClerkWebhookService {

    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Value("${CLERK_WEBHOOK_SIGNING_SECRET:}")
    private String signingSecret;

    public ClerkWebhookService(
            UserRepository userRepository,
            ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Map<String, Object> handleWebhook(
            String payload,
            String webhookId,
            String webhookTimestamp,
            String webhookSignature) {

        if (signingSecret == null || signingSecret.isBlank()) {
            throw new IllegalStateException(
                    "Webhook signing secret is not configured");
        }

        if (!verifySignature(
                payload,
                webhookId,
                webhookTimestamp,
                webhookSignature)) {
            throw new IllegalArgumentException(
                    "Webhook verification failed");
        }

        try {
            JsonNode event = objectMapper.readTree(payload);

            String eventType = event.path("type").asText("");
            JsonNode data = event.path("data");
            String userId = data.path("id").asText("");

            switch (eventType) {

                case "user.created":
                case "user.updated":
                    saveUser(data, userId);
                    break;

                case "user.deleted":
                    if (!userId.isBlank()) {
                        userRepository.deleteById(userId);
                    }
                    break;

                default:
                    System.out.println(
                            "Unhandled Clerk event: " + eventType);
            }

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("eventType", eventType);

            return response;

        } catch (IllegalArgumentException | IllegalStateException error) {
            throw error;
        } catch (Exception error) {
            throw new RuntimeException(
                    "Webhook event processing failed", error);
        }
    }

    private void saveUser(JsonNode data, String userId) {

        if (userId.isBlank()) {
            throw new IllegalArgumentException(
                    "Clerk user ID is missing");
        }

        String primaryEmailId =
                data.path("primary_email_address_id").asText("");

        String email = "";

        JsonNode emailAddresses = data.path("email_addresses");

        if (emailAddresses.isArray()) {

            for (JsonNode emailAddress : emailAddresses) {

                String addressId =
                        emailAddress.path("id").asText("");

                if (addressId.equals(primaryEmailId)) {
                    email = emailAddress.path("email_address").asText("");
                    break;
                }
            }

            if (email.isBlank() && !emailAddresses.isEmpty()) {
                email = emailAddresses.get(0)
                        .path("email_address").asText("");
            }
        }

        if (email.isBlank()) {
            throw new IllegalArgumentException(
                    "User email address is missing in Clerk event");
        }

        String firstName = data.path("first_name").asText("");
        String lastName = data.path("last_name").asText("");

        String name = (firstName + " " + lastName).trim();

        if (name.isBlank()) {
            name = "User";
        }

        String image = data.path("image_url").asText("");

        User user = userRepository.findById(userId)
                .orElseGet(User::new);

        user.setId(userId);
        user.setName(name);
        user.setEmail(email);
        user.setImage(image);

        userRepository.save(user);

        System.out.println(
                "Clerk user synchronized successfully: " + userId);
    }

    private boolean verifySignature(
            String payload,
            String webhookId,
            String webhookTimestamp,
            String webhookSignature) {

        try {
            if (webhookId == null ||
                    webhookTimestamp == null ||
                    webhookSignature == null) {
                return false;
            }

            long timestamp = Long.parseLong(webhookTimestamp);
            long currentTime = System.currentTimeMillis() / 1000;

            if (Math.abs(currentTime - timestamp) > 300) {
                return false;
            }

            if (!signingSecret.startsWith("whsec_")) {
                return false;
            }

            byte[] secretBytes = Base64.getDecoder().decode(
                    signingSecret.substring(6));

            String signedContent =
                    webhookId + "." + webhookTimestamp + "." + payload;

            Mac mac = Mac.getInstance("HmacSHA256");

            mac.init(new SecretKeySpec(
                    secretBytes, "HmacSHA256"));

            byte[] digest = mac.doFinal(
                    signedContent.getBytes(StandardCharsets.UTF_8));

            String expectedSignature =
                    Base64.getEncoder().encodeToString(digest);

            for (String signature : webhookSignature.split(" ")) {

                if (signature.startsWith("v1,")) {

                    String actualSignature =
                            signature.substring(3);

                    if (MessageDigest.isEqual(
                            expectedSignature.getBytes(StandardCharsets.UTF_8),
                            actualSignature.getBytes(StandardCharsets.UTF_8))) {
                        return true;
                    }
                }
            }

            return false;

        } catch (Exception error) {
            return false;
        }
    }
}
