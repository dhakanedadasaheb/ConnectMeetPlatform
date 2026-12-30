
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingNote;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingNoteRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;

@Service
@Transactional
public class MeetingNotesService {

    private final MeetingRepository meetingRepository;
    private final MeetingNoteRepository meetingNoteRepository;

    public MeetingNotesService(
            MeetingRepository meetingRepository,
            MeetingNoteRepository meetingNoteRepository) {
        this.meetingRepository = meetingRepository;
        this.meetingNoteRepository = meetingNoteRepository;
    }

    private Meeting getAuthorizedMeeting(String meetingCode, String userId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));

        boolean authorized = meetingRepository.findUserMeetings(userId)
                .stream()
                .anyMatch(userMeeting -> userMeeting.getId().equals(meeting.getId()));

        if (!authorized) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not authorized to access these notes");
        }

        return meeting;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMeetingNotes(String meetingCode, String userId) {

        Meeting meeting = getAuthorizedMeeting(meetingCode, userId);

        MeetingNote note = meetingNoteRepository
                .findByMeeting_Id(meeting.getId())
                .orElse(null);

        return createNoteResponse(meeting, note);
    }

    public Map<String, Object> saveMeetingNotes(
            String meetingCode,
            String userId,
            String notesContent) {

        Meeting meeting = getAuthorizedMeeting(meetingCode, userId);

        MeetingNote note = meetingNoteRepository
                .findByMeeting_Id(meeting.getId())
                .orElseGet(() -> MeetingNote.builder()
                        .meeting(meeting)
                        .build());

        note.setNotesContent(notesContent == null ? "" : notesContent);

        note = meetingNoteRepository.save(note);

        return createNoteResponse(meeting, note);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllMeetingNotes(String userId) {

        List<Meeting> meetings = meetingRepository.findUserMeetings(userId);

        if (meetings.isEmpty()) {
            return new ArrayList<>();
        }

        List<Long> meetingIds = meetings.stream()
                .map(Meeting::getId)
                .toList();

        List<MeetingNote> savedNotes = meetingNoteRepository
                .findByMeeting_IdInOrderByUpdatedAtDesc(meetingIds);

        List<Map<String, Object>> result = new ArrayList<>();

        for (MeetingNote note : savedNotes) {
            result.add(createNoteResponse(note.getMeeting(), note));
        }

        return result;
    }

    private Map<String, Object> createNoteResponse(
            Meeting meeting,
            MeetingNote note) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", note == null ? null : note.getId());
        response.put("meetingId", meeting.getMeetingId());
        response.put("meetingTitle", meeting.getTitle());
        response.put("notesContent",
                note == null || note.getNotesContent() == null
                        ? ""
                        : note.getNotesContent());
        response.put("updatedAt", note == null ? null : note.getUpdatedAt());

        return response;
    }
}
