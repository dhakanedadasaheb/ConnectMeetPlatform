
package com.SpringBoot.ConnectMeetBackend.organization.Service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class ClerkUserVerificationService {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public ClerkUserVerificationService(
            @Value("${clerk.secret-key}") String secretKey,
            ObjectMapper objectMapper) {

        if (secretKey == null || secretKey.isBlank()) {
            throw new IllegalStateException("Clerk secret key is not configured");
        }

        this.objectMapper = objectMapper;

        this.restClient = RestClient.builder()
                .baseUrl("https://api.clerk.com/v1")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + secretKey.trim())
                .defaultHeader(HttpHeaders.ACCEPT, "application/json")
                .build();
    }

    public VerifiedClerkUser verifyUser(String clerkUserId) {

        if (clerkUserId == null || clerkUserId.isBlank()) {
            throw new RuntimeException("Clerk user ID is required");
        }

        clerkUserId = clerkUserId.trim();

        if (!clerkUserId.startsWith("user_")) {
            throw new RuntimeException("Invalid Clerk User ID");
        }

        String response;

        try {
            response = restClient.get()
                    .uri("/users/{userId}", clerkUserId)
                    .retrieve()
                    .body(String.class);

        } catch (RestClientResponseException e) {
            throw new RuntimeException(
                    "Clerk API error: HTTP " + e.getStatusCode().value());
        }

        if (response == null || response.isBlank()) {
            throw new RuntimeException("Empty response from Clerk API");
        }

        JsonNode user = objectMapper.readTree(response);

        if (!clerkUserId.equals(user.path("id").asString(""))) {
            throw new RuntimeException("Clerk user verification failed");
        }

        String firstName = user.path("first_name").asString("");
        String lastName = user.path("last_name").asString("");

        String fullName = (firstName + " " + lastName).trim();

        String primaryEmailId =
                user.path("primary_email_address_id").asString("");

        String email = null;

        JsonNode emailAddresses = user.path("email_addresses");

        if (emailAddresses.isArray()) {
            for (JsonNode emailNode : emailAddresses) {
                if (primaryEmailId.equals(emailNode.path("id").asString(""))) {
                    email = emailNode.path("email_address").asString("");
                    break;
                }
            }
        }

        if (email == null || email.isBlank()) {
            throw new RuntimeException("Primary email not found for Clerk user");
        }

        if (fullName.isBlank()) {
            fullName = email;
        }

        return new VerifiedClerkUser(clerkUserId, fullName, email);
    }

    public record VerifiedClerkUser(
            String clerkUserId,
            String fullName,
            String email) {
    }
}
