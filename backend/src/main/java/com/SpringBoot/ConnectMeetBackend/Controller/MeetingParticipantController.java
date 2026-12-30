
package com.SpringBoot.ConnectMeetBackend.Controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingParticipant;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingParticipantService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/meetings/{meetingId}/participants")
@RequiredArgsConstructor
public class MeetingParticipantController {

    private final MeetingParticipantService participantService;

    @PostMapping("/join")
    public ResponseEntity<?> joinMeeting(
            @PathVariable String meetingId,
            Authentication authentication) {

        MeetingParticipant participant =
                participantService.joinMeeting(meetingId, authentication.getName());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Joined meeting successfully");
        response.put("participant", convertToMap(participant));

        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<?> getParticipants(
            @PathVariable String meetingId,
            Authentication authentication) {

        List<MeetingParticipant> participants =
                participantService.getParticipants(meetingId, authentication.getName());

        List<Map<String, Object>> result = participants.stream()
                .map(this::convertToMap)
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("participants", result);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/leave")
    public ResponseEntity<?> leaveMeeting(
            @PathVariable String meetingId,
            Authentication authentication) {

        participantService.leaveMeeting(meetingId, authentication.getName());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Left meeting successfully");

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> convertToMap(MeetingParticipant participant) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", participant.getId());
        result.put("name", participant.getName());
        result.put("joined_at", participant.getJoinedAt());
        result.put("left_at", participant.getLeftAt());

        if (participant.getUser() != null) {
            Map<String, Object> user = new LinkedHashMap<>();
            user.put("id", participant.getUser().getId());
            user.put("name", participant.getUser().getName());
            user.put("email", participant.getUser().getEmail());
            result.put("user", user);
        } else {
            result.put("user", null);
        }

        return result;
    }
}
