
package com.SpringBoot.ConnectMeetBackend.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.SpringBoot.ConnectMeetBackend.Service.MeetingMessageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/meetings/{meetingId}/messages")
@RequiredArgsConstructor
public class MeetingMessageController {

    private final MeetingMessageService messageService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getMessages(
            @PathVariable String meetingId) {

        return ResponseEntity.ok(
                messageService.getMessages(meetingId));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> sendMessage(
            @PathVariable String meetingId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        Map<String, Object> response = messageService.sendMessage(
                meetingId,
                authentication.getName(),
                request.get("text"));

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
