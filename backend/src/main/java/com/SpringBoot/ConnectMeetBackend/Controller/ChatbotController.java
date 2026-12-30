
package com.SpringBoot.ConnectMeetBackend.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.SpringBoot.ConnectMeetBackend.Service.ChatbotService;

@RestController
@RequestMapping("/api/chatbot")
@CrossOrigin(origins = "http://localhost:5173")
public class ChatbotController {

    private final ChatbotService chatbotService;

    public ChatbotController(ChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> chat(
            @RequestBody ChatbotRequest request
    ) {

        if (request.message() == null || request.message().isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Please enter a message.")
            );
        }

        String reply = chatbotService.getChatbotResponse(
                request.message(),
                request.history()
        );

        return ResponseEntity.ok(
                Map.of("reply", reply)
        );
    }

    public record ChatbotRequest(
            String message,
            List<Map<String, String>> history
    ) {}
}
