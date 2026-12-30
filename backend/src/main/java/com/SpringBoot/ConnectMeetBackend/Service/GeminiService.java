
package com.SpringBoot.ConnectMeetBackend.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient;

    public GeminiService() {
        this.restClient = RestClient.create();
    }


private String generateText(String prompt) {

    if (apiKey == null || apiKey.isBlank()) {
        throw new IllegalStateException(
                "Gemini API key is not configured."
        );
    }

    Map<String, Object> requestBody = Map.of(
            "contents",
            List.of(
                    Map.of(
                            "parts",
                            List.of(Map.of("text", prompt))
                    )
            )
    );

    Map<?, ?> response = restClient.post()
            .uri(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={key}",
                    apiKey
            )
            .contentType(MediaType.APPLICATION_JSON)
            .body(requestBody)
            .retrieve()
            .onStatus(
                    status -> status.isError(),
                    (request, responseBody) -> {
                        try {
                            String errorBody = new String(
                                    responseBody.getBody().readAllBytes(),
                                    StandardCharsets.UTF_8
                            );

                            throw new IllegalStateException(
                                    "Gemini API error. HTTP Status: "
                                    + responseBody.getStatusCode()
                                    + ", Details: "
                                    + errorBody
                            );

                        } catch (IOException e) {
                            throw new IllegalStateException(
                                    "Could not read Gemini API error.",
                                    e
                            );
                        }
                    }
            )
            .body(Map.class);

    if (response == null) {
        throw new IllegalStateException(
                "Gemini returned an empty response."
        );
    }

    List<?> candidates = (List<?>) response.get("candidates");

    if (candidates == null || candidates.isEmpty()) {
        Object feedback = response.get("promptFeedback");

        throw new IllegalStateException(
                "Gemini returned no candidates. Feedback: " + feedback
        );
    }

    Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);

    Object finishReason = candidate.get("finishReason");

    Map<?, ?> content = (Map<?, ?>) candidate.get("content");

    if (content == null) {
        throw new IllegalStateException(
                "Gemini returned no content. Finish reason: "
                + finishReason
        );
    }

    List<?> parts = (List<?>) content.get("parts");

    if (parts == null || parts.isEmpty()) {
        throw new IllegalStateException(
                "Gemini returned no text parts. Finish reason: "
                + finishReason
        );
    }

    StringBuilder result = new StringBuilder();

    for (Object part : parts) {
        if (part instanceof Map<?, ?> partMap) {
            Object generatedText = partMap.get("text");

            if (generatedText != null) {
                result.append(generatedText);
            }
        }
    }

    if (result.toString().isBlank()) {
        throw new IllegalStateException(
                "Gemini generated empty text. Finish reason: "
                + finishReason
        );
    }

    return result.toString().trim();
}


    public String generateSummary(String meetingContent) {

        if (meetingContent == null || meetingContent.isBlank()) {
            throw new IllegalArgumentException(
                    "Meeting content is empty. Cannot generate summary."
            );
        }

        String prompt = """
                You are a professional meeting assistant.

                Analyze the following meeting transcript and chat messages.

                Generate a structured meeting summary containing:

                1. Meeting Overview
                2. Key Discussion Points
                3. Decisions Made
                4. Action Items with responsible persons, if mentioned
                5. Pending Tasks
                6. Important Questions

                Instructions:
                - Use clear and simple language.
                - Organize the summary with headings.
                - Do not invent information.
                - Do not assume decisions or action items.
                - If information is unavailable, mention that it was not discussed.

                Meeting Content:

                """ + meetingContent;

        return generateText(prompt);
    }

    public String translateText(String text, String targetLanguage) {

        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException(
                    "Text to translate cannot be empty."
            );
        }

        if (targetLanguage == null || targetLanguage.isBlank()) {
            throw new IllegalArgumentException(
                    "Target language cannot be empty."
            );
        }

        String prompt = """
                You are a professional language translator.

                Translate the following text into: %s

                Instructions:
                - Automatically detect the source language.
                - Preserve the original meaning.
                - Use natural and grammatically correct language.
                - Do not summarize or explain.
                - Return only the translated text.
                - Preserve names, numbers and technical terms accurately.

                Text:

                %s

                """.formatted(targetLanguage, text);

        return generateText(prompt);
    }



public String generateChatbotResponse(
        String message,
        List<Map<String, String>> history
) {
    if (message == null || message.isBlank()) {
        throw new IllegalArgumentException("Chat message cannot be empty.");
    }

    if (message.length() > 4000) {
        throw new IllegalArgumentException("Chat message cannot exceed 4000 characters.");
    }

    StringBuilder prompt = new StringBuilder();

    prompt.append("""
            You are an intelligent, natural and helpful AI assistant.

            Respond exactly like a high-quality ChatGPT conversation.

            Follow these rules:

            - Write naturally, like a knowledgeable human having a conversation.
            - Answer directly without unnecessary introductions.
            - Understand the context and intention behind every question.
            - Give short answers to simple questions.
            - Give detailed answers when the question needs explanation.
            - Use simple, clear and natural language.
            - Do not use headings unless genuinely necessary.
            - Never use Markdown heading symbols such as #, ## or ###.
            - Do not force numbered lists or bullet points.
            - Use bullet points only when they make the answer easier to understand.
            - Use bold text only for important words when helpful.
            - Use normal paragraphs by default.
            - Use Markdown code blocks for programming code.
            - Maintain context across follow-up questions.
            - Avoid repetitive sentences and robotic language.
            - Do not repeat greetings or introduce yourself unnecessarily.
            - Do not add unnecessary conclusions or summaries.
            - Never invent facts.
            - If you are unsure, clearly say so.
            - Adapt your answer to the user's requested format.

            For programming questions:
            Explain the logic clearly and provide correct code.
            Prefer simple solutions before advanced solutions.

            For general questions:
            Answer naturally and conversationally without forcing a template.

            Your goal is to make every response feel natural, intelligent,
            clear and useful, just like ChatGPT.

            Previous conversation:

            """);

    if (history != null && !history.isEmpty()) {
        int start = Math.max(0, history.size() - 10);

        for (int i = start; i < history.size(); i++) {
            Map<String, String> item = history.get(i);

            if (item == null) continue;

            String role = item.get("role");
            String content = item.get("content");

            if (role == null || content == null || content.isBlank()) continue;

            if (!role.equals("user") && !role.equals("assistant")) continue;

            prompt.append(role.equals("user") ? "User: " : "Assistant: ");
            prompt.append(content);
            prompt.append("\n\n");
        }
    }

    prompt.append("Current user message:\n");
    prompt.append(message);
    prompt.append("\n\nAssistant:");

    return generateText(prompt.toString());
}

}
