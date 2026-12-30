
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

@Service
public class ChatbotService {

    private final GeminiService geminiService;

    public ChatbotService(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    public String getChatbotResponse(
            String message,
            List<Map<String, String>> history
    ) {
        return geminiService.generateChatbotResponse(message, history);
    }
}
