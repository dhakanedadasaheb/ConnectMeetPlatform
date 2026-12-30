
package com.SpringBoot.ConnectMeetBackend.Controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingRecording;
import com.SpringBoot.ConnectMeetBackend.Service.MeetingRecordingService;

@RestController
@RequestMapping("/api/recordings")
public class MeetingRecordingController {
    private final MeetingRecordingService recordingService;

    public MeetingRecordingController(MeetingRecordingService recordingService) {
        this.recordingService = recordingService;
    }

    @PostMapping(value = "/upload", consumes = "multipart/form-data")
    public ResponseEntity<Map<String, Object>> uploadRecording(
            @RequestParam("file") MultipartFile file,
            @RequestParam("meetingId") String meetingId,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "durationSeconds", required = false) Long durationSeconds,
            Authentication authentication) throws IOException {
        if (durationSeconds != null && durationSeconds < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid recording duration");
        }
        MeetingRecording recording = recordingService.uploadRecording(
                meetingId, authentication.getName(), title, durationSeconds, file);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(recording));
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getMyRecordings(Authentication authentication) {
        return ResponseEntity.ok(recordingService.getMyRecordings(authentication.getName())
                .stream().map(this::toResponse).toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getRecording(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(toResponse(
                recordingService.getRecording(id, authentication.getName())));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Void> downloadRecording(
            @PathVariable Long id,
            Authentication authentication) {
        MeetingRecording recording = recordingService.getRecording(id, authentication.getName());
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, recording.getFileUrl())
                .build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteRecording(
            @PathVariable Long id,
            Authentication authentication) throws IOException {
        recordingService.deleteRecording(id, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Recording deleted successfully"));
    }

    private Map<String, Object> toResponse(MeetingRecording recording) {
        return Map.ofEntries(
                Map.entry("id", recording.getId()),
                Map.entry("meetingId", recording.getMeetingId()),
                Map.entry("userId", recording.getUserId()),
                Map.entry("title", recording.getTitle() == null ? "" : recording.getTitle()),
                Map.entry("fileName", recording.getFileName()),
                Map.entry("fileUrl", recording.getFileUrl()),
                Map.entry("durationSeconds", recording.getDurationSeconds() == null ? 0L : recording.getDurationSeconds()),
                Map.entry("fileSize", recording.getFileSize() == null ? 0L : recording.getFileSize()),
                Map.entry("contentType", recording.getContentType() == null ? "" : recording.getContentType()),
                Map.entry("createdAt", recording.getCreatedAt() == null ? "" : recording.getCreatedAt().toString())
        );
    }
}
