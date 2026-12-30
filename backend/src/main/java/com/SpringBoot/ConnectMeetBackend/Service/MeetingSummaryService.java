
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingSummary;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingSummaryRepository;

@Service
@Transactional
public class MeetingSummaryService {

    private final MeetingRepository meetingRepository;
    private final MeetingSummaryRepository summaryRepository;
    private final GeminiService geminiService;

    public MeetingSummaryService(
            MeetingRepository meetingRepository,
            MeetingSummaryRepository summaryRepository,
            GeminiService geminiService) {
        this.meetingRepository = meetingRepository;
        this.summaryRepository = summaryRepository;
        this.geminiService = geminiService;
    }

    private Meeting getAuthorizedMeeting(String meetingCode, String userId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));

        boolean authorized = meetingRepository.findUserMeetings(userId)
                .stream()
                .anyMatch(userMeeting ->
                        userMeeting.getId().equals(meeting.getId()));

        if (!authorized) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this meeting summary");
        }

        return meeting;
    }

    public Map<String, Object> generateSummary(
            String meetingCode,
            String userId,
            String meetingContent) {

        Meeting meeting = getAuthorizedMeeting(meetingCode, userId);

        if (meetingContent == null || meetingContent.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Meeting content is empty");
        }

        String generatedSummary =
                geminiService.generateSummary(meetingContent);

        MeetingSummary summary = summaryRepository
                .findByMeeting_Id(meeting.getId())
                .orElseGet(() -> MeetingSummary.builder()
                        .meeting(meeting)
                        .build());

        summary.setSummaryContent(generatedSummary);

        summary = summaryRepository.save(summary);

        return createSummaryResponse(meeting, summary);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMeetingSummary(
            String meetingCode,
            String userId) {

        Meeting meeting = getAuthorizedMeeting(meetingCode, userId);

        MeetingSummary summary = summaryRepository
                .findByMeeting_Id(meeting.getId())
                .orElse(null);

        return createSummaryResponse(meeting, summary);
    }

    private Map<String, Object> createSummaryResponse(
            Meeting meeting,
            MeetingSummary summary) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", summary == null ? null : summary.getId());
        response.put("meetingId", meeting.getMeetingId());
        response.put("meetingTitle", meeting.getTitle());
        response.put("summaryContent",
                summary == null ? "" : summary.getSummaryContent());
        response.put("createdAt",
                summary == null ? null : summary.getCreatedAt());
        response.put("updatedAt",
                summary == null ? null : summary.getUpdatedAt());

        return response;
    }
}
