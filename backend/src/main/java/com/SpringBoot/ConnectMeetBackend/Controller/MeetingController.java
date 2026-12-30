
package com.SpringBoot.ConnectMeetBackend.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Service.MeetingAssistantService;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingNotesService;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingService;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingSummaryService;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingTranscriptionService;

@RestController
@RequestMapping("/api/meetings")
public class MeetingController {

    private final MeetingService meetingService;
    private final MeetingNotesService meetingNotesService;
    private final MeetingSummaryService meetingSummaryService;
    private final MeetingAssistantService meetingAssistantService;
    private final MeetingTranscriptionService meetingTranscriptionService;

    public MeetingController(
            MeetingService meetingService,
            MeetingNotesService meetingNotesService,
            MeetingSummaryService meetingSummaryService,
            MeetingAssistantService meetingAssistantService,
            MeetingTranscriptionService meetingTranscriptionService) {
        this.meetingService = meetingService;
        this.meetingNotesService = meetingNotesService;
        this.meetingSummaryService = meetingSummaryService;
        this.meetingAssistantService = meetingAssistantService;
        this.meetingTranscriptionService = meetingTranscriptionService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createMeeting(
            @RequestBody(required = false) Map<String, Object> request,
            Authentication authentication) {

        String title = request == null ? null : (String) request.get("title");
        Long organizationId = null;

        if (request != null && request.get("organizationId") != null) {
            try {
                organizationId = Long.valueOf(request.get("organizationId").toString());
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid organizationId");
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(meetingService.createMeeting(authentication.getName(), title, organizationId));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getMeetingStats(Authentication authentication) {
        return ResponseEntity.ok(meetingService.getMeetingStats(authentication.getName()));
    }

    @GetMapping("/sessions")
    public ResponseEntity<Map<String, Object>> getUserSessions(Authentication authentication) {
        return ResponseEntity.ok(meetingService.getUserSessions(authentication.getName()));
    }

    @GetMapping("/sessions/{id}")
    public ResponseEntity<Map<String, Object>> getSessionDetails(
            @PathVariable String id,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingService.getSessionDetails(id, authentication.getName()));
    }

    @GetMapping("/notes")
    public ResponseEntity<List<Map<String, Object>>> getAllMeetingNotes(Authentication authentication) {
        return ResponseEntity.ok(meetingNotesService.getAllMeetingNotes(authentication.getName()));
    }

    @GetMapping("/{meetingId}/notes")
    public ResponseEntity<Map<String, Object>> getMeetingNotes(
            @PathVariable String meetingId,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingNotesService.getMeetingNotes(meetingId, authentication.getName()));
    }

    @PutMapping("/{meetingId}/notes")
    public ResponseEntity<Map<String, Object>> saveMeetingNotes(
            @PathVariable String meetingId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {

        String notesContent = request == null ? "" : request.get("notesContent");

        return ResponseEntity.ok(
                meetingNotesService.saveMeetingNotes(
                        meetingId, authentication.getName(), notesContent));
    }

    @PostMapping("/{meetingId}/summary")
    public ResponseEntity<Map<String, Object>> generateMeetingSummary(
            @PathVariable String meetingId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {

        String meetingContent = request == null ? "" : request.get("meetingContent");

        return ResponseEntity.ok(
                meetingSummaryService.generateSummary(
                        meetingId, authentication.getName(), meetingContent));
    }

    @GetMapping("/{meetingId}/summary")
    public ResponseEntity<Map<String, Object>> getMeetingSummary(
            @PathVariable String meetingId,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingSummaryService.getMeetingSummary(meetingId, authentication.getName()));
    }

    @PostMapping("/{meetingId}/assistant")
    public ResponseEntity<Map<String, Object>> askMeetingAssistant(
            @PathVariable String meetingId,
            @RequestBody(required = false) Map<String, Object> request,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingAssistantService.askAssistant(
                        meetingId, authentication.getName(),
                        request == null ? Map.of() : request));
    }

    @GetMapping("/{meetingId}/transcription")
    public ResponseEntity<List<Map<String, Object>>> getTranscriptions(
            @PathVariable String meetingId,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingTranscriptionService.getTranscriptions(
                        meetingId, authentication.getName()));
    }

    @PostMapping("/{meetingId}/transcription")
    public ResponseEntity<Map<String, Object>> saveTranscription(
            @PathVariable String meetingId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                meetingTranscriptionService.saveTranscription(
                        meetingId, authentication.getName(),
                        request == null ? Map.of() : request));
    }

    @PostMapping("/{meetingId}/transcription/translate")
    public ResponseEntity<Map<String, Object>> translateTranscription(
            @PathVariable String meetingId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingTranscriptionService.translateText(
                        meetingId, authentication.getName(),
                        request == null ? Map.of() : request));
    }

    @GetMapping("/{meetingId}")
    public ResponseEntity<Map<String, Object>> getMeeting(
            @PathVariable String meetingId,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingService.getMeeting(meetingId, authentication.getName()));
    }

    @PostMapping("/{meetingId}/end")
    public ResponseEntity<Map<String, Object>> endMeeting(
            @PathVariable String meetingId,
            Authentication authentication) {
        return ResponseEntity.ok(
                meetingService.endMeeting(meetingId, authentication.getName()));
    }
}
