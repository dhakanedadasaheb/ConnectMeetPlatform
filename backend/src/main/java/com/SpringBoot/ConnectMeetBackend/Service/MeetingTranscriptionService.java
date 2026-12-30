
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingTranscription;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingTranscriptionRepository;

@Service
public class MeetingTranscriptionService {

    private final MeetingRepository meetingRepository;
    private final MeetingTranscriptionRepository transcriptionRepository;
    private final GeminiService geminiService;

    public MeetingTranscriptionService(
            MeetingRepository meetingRepository,
            MeetingTranscriptionRepository transcriptionRepository,
            GeminiService geminiService) {

        this.meetingRepository = meetingRepository;
        this.transcriptionRepository = transcriptionRepository;
        this.geminiService = geminiService;
    }

    private Meeting getAuthorizedMeeting(String meetingId, String userId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Meeting not found"
                ));

        boolean authorized = meetingRepository.findUserMeetings(userId)
                .stream()
                .anyMatch(userMeeting ->
                        userMeeting.getId().equals(meeting.getId())
                );

        if (!authorized) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not a participant of this meeting"
            );
        }

        return meeting;
    }

    private Map<String, Object> toResponse(MeetingTranscription item) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", item.getId());
        response.put("userId", item.getUserId());
        response.put("speakerName", item.getSpeakerName());
        response.put("transcriptText", item.getTranscriptText());
        response.put("languageCode", item.getLanguageCode());
        response.put("createdAt", item.getCreatedAt());

        return response;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getTranscriptions(
            String meetingId,
            String userId) {

        getAuthorizedMeeting(meetingId, userId);

        return transcriptionRepository
                .findByMeeting_MeetingIdOrderByCreatedAtAsc(meetingId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public Map<String, Object> saveTranscription(
            String meetingId,
            String userId,
            Map<String, String> request) {

        Meeting meeting = getAuthorizedMeeting(meetingId, userId);

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transcript data is required"
            );
        }

        String transcriptText = request.get("transcriptText");
        String speakerName = request.get("speakerName");
        String languageCode = request.get("languageCode");

        if (transcriptText == null || transcriptText.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transcript text cannot be empty"
            );
        }

        if (speakerName == null || speakerName.isBlank()) {
            speakerName = "Participant";
        }

        if (languageCode == null || languageCode.isBlank()) {
            languageCode = "en-IN";
        }

        MeetingTranscription transcription = MeetingTranscription.builder()
                .meeting(meeting)
                .userId(userId)
                .speakerName(speakerName.trim())
                .transcriptText(transcriptText.trim())
                .languageCode(languageCode.trim())
                .build();

        MeetingTranscription saved =
                transcriptionRepository.save(transcription);

        return toResponse(saved);
    }

    public Map<String, Object> translateText(
            String meetingId,
            String userId,
            Map<String, String> request) {

        getAuthorizedMeeting(meetingId, userId);

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Translation data is required"
            );
        }

        String text = request.get("text");
        String targetLanguage = request.get("targetLanguage");

        if (text == null || text.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter text to translate"
            );
        }

        if (targetLanguage == null || targetLanguage.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select a target language"
            );
        }

        String translatedText = geminiService.translateText(
                text.trim(),
                targetLanguage.trim()
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("originalText", text.trim());
        response.put("targetLanguage", targetLanguage.trim());
        response.put("translatedText", translatedText);

        return response;
    }
}
