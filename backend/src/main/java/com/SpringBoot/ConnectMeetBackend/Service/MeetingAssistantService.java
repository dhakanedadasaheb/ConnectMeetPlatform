
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;

@Service
@Transactional
public class MeetingAssistantService {

    private final MeetingRepository meetingRepository;
    private final RestClient restClient;

    @Value("${gemini.api.key}")
    private String apiKey;

    public MeetingAssistantService(MeetingRepository meetingRepository) {
        this.meetingRepository = meetingRepository;
        this.restClient = RestClient.create();
    }

    private Meeting getAuthorizedMeeting(String meetingCode, String userId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Meeting not found"));

        boolean authorized = meetingRepository.findUserMeetings(userId)
                .stream()
                .anyMatch(userMeeting ->
                        userMeeting.getId().equals(meeting.getId()));

        if (!authorized) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this meeting");
        }

        return meeting;
    }

    public Map<String, Object> askAssistant(
            String meetingCode,
            String userId,
            Map<String, Object> request) {

        Meeting meeting = getAuthorizedMeeting(meetingCode, userId);

        String question = request.get("prompt") == null
                ? ""
                : request.get("prompt").toString().trim();

        if (question.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a question");
        }

        String meetingContent = request.get("meetingContent") == null
                ? "No meeting transcript or chat messages were provided."
                : request.get("meetingContent").toString();

        Object historyObject = request.get("conversationHistory");

        StringBuilder conversation = new StringBuilder();

        if (historyObject instanceof List<?> history) {
            for (Object item : history) {
                if (item instanceof Map<?, ?> message) {

                    Object role = message.get("role");
                    Object text = message.get("text");

                    if (text != null) {
                        conversation.append(
                                role == null ? "user" : role.toString())
                                .append(": ")
                                .append(text)
                                .append("\n");
                    }
                }
            }
        }

        String prompt = """
                You are ConnectMeet AI Meeting Assistant.

                Answer in simple, clear English.

                RESPONSE STYLE:
                - Keep answers short, normally 4 to 8 lines.
                - Answer the question directly.
                - Do not use Markdown headings or # symbols.
                - Avoid long introductions and unnecessary explanations.
                - Use simple bullet points only when needed.
                - Give one short example only when useful.
                - Do not repeat the same information.
                - Use code blocks only when the user asks for code.
                - Give detailed explanations only when the user explicitly asks.

                QUESTION HANDLING:
                - For general questions, use your general knowledge.
                - For meeting-related questions, use the meeting transcript and chat.
                - Never invent meeting discussions or decisions.
                - If meeting-specific information is missing, say so briefly.
                - For questions involving both, clearly separate general
                  knowledge from meeting information.

                MEETING TITLE:
                %s

                MEETING TRANSCRIPT AND CHAT:
                %s

                PREVIOUS CONVERSATION:
                %s

                CURRENT USER QUESTION:
                %s

                Give a concise and helpful answer.
                """.formatted(
                    meeting.getTitle(),
                    meetingContent,
                    conversation,
                    question
                );

        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Gemini API key is not configured");
        }

        Map<String, Object> requestBody = Map.of(
                "contents",
                List.of(
                        Map.of(
                                "parts",
                                List.of(
                                        Map.of("text", prompt)
                                )
                        )
                )
        );

        try {

            Map<?, ?> geminiResponse = restClient.post()
                    .uri(
                            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={key}",
                            apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);

            if (geminiResponse == null) {
                throw new IllegalStateException(
                        "Empty response received from Gemini");
            }

            List<?> candidates =
                    (List<?>) geminiResponse.get("candidates");

            if (candidates == null || candidates.isEmpty()) {
                throw new IllegalStateException(
                        "Gemini did not generate an answer");
            }

            Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);

            Map<?, ?> content = (Map<?, ?>) candidate.get("content");

            if (content == null) {
                throw new IllegalStateException(
                        "Gemini returned empty content");
            }

            List<?> parts = (List<?>) content.get("parts");

            if (parts == null || parts.isEmpty()) {
                throw new IllegalStateException(
                        "Gemini returned an empty answer");
            }

            Map<?, ?> firstPart = (Map<?, ?>) parts.get(0);

            Object answer = firstPart.get("text");

            if (answer == null || answer.toString().isBlank()) {
                throw new IllegalStateException(
                        "Gemini returned an empty answer");
            }

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("meetingId", meeting.getMeetingId());
            response.put("meetingTitle", meeting.getTitle());
            response.put("answer", answer.toString());

            return response;

        } catch (ResponseStatusException exception) {

            throw exception;

        } catch (Exception exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Meeting Assistant could not generate an answer: "
                            + exception.getMessage());
        }
    }
}
