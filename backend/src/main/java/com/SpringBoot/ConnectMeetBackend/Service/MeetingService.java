
package com.SpringBoot.ConnectMeetBackend.Service;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingMessage;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingParticipant;
import com.SpringBoot.ConnectMeetBackend.Entity.User;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingMessageRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingParticipantRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.UserRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationMemberRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationRepository;

@Service
@Transactional
public class MeetingService {

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final MeetingParticipantRepository participantRepository;
    private final MeetingMessageRepository messageRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository organizationMemberRepository;

    public MeetingService(
            MeetingRepository meetingRepository,
            UserRepository userRepository,
            MeetingParticipantRepository participantRepository,
            MeetingMessageRepository messageRepository,
            OrganizationRepository organizationRepository,
            OrganizationMemberRepository organizationMemberRepository) {
        this.meetingRepository = meetingRepository;
        this.userRepository = userRepository;
        this.participantRepository = participantRepository;
        this.messageRepository = messageRepository;
        this.organizationRepository = organizationRepository;
        this.organizationMemberRepository = organizationMemberRepository;
    }

    public Map<String, Object> createMeeting(String userId, String title) {
        return createMeeting(userId, title, null);
    }

    public Map<String, Object> createMeeting(String userId, String title, Long organizationId) {
        User host = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (organizationId != null) {
            Organization organization = organizationRepository.findById(organizationId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found"));

            if (!"APPROVED".equalsIgnoreCase(organization.getStatus())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Organization is not approved");
            }

            if (!isApprovedOrganizationMember(organizationId, userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Only approved organization members can create organization meetings");
            }
        }

        String meetingId = generateMeetingId();
        while (meetingRepository.existsByMeetingId(meetingId)) {
            meetingId = generateMeetingId();
        }

        Meeting meeting = Meeting.builder()
                .meetingId(meetingId)
                .title(title == null || title.isBlank() ? "Instant Meeting" : title)
                .host(host)
                .status("active")
                .organizationId(organizationId)
                .build();

        meeting = meetingRepository.save(meeting);

        MeetingParticipant participant = MeetingParticipant.builder()
                .meeting(meeting)
                .user(host)
                .name(host.getName())
                .build();

        participantRepository.save(participant);

        Map<String, Object> meetingData = new LinkedHashMap<>();
        meetingData.put("id", meeting.getId());
        meetingData.put("meeting_id", meeting.getMeetingId());
        meetingData.put("title", meeting.getTitle());
        meetingData.put("host_id", host.getId());
        meetingData.put("organization_id", organizationId);
        meetingData.put("status", meeting.getStatus());
        meetingData.put("created_at", meeting.getCreatedAt());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Meeting created successfully");
        response.put("meeting", meetingData);
        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMeeting(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);
        ensureActiveMeeting(meeting);

        if (meeting.getOrganizationId() != null
                && !isMeetingHost(meeting, userId)
                && !isApprovedOrganizationMember(meeting.getOrganizationId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are not an approved member of this organization");
        }

        Map<String, Object> host = createMap(
                "id", meeting.getHost().getId(),
                "name", meeting.getHost().getName(),
                "email", meeting.getHost().getEmail());

        Map<String, Object> meetingData = createMap(
                "id", meeting.getId(),
                "meeting_id", meeting.getMeetingId(),
                "title", meeting.getTitle(),
                "status", meeting.getStatus(),
                "organization_id", meeting.getOrganizationId(),
                "created_at", meeting.getCreatedAt(),
                "host", host);

        return createMap("meeting", meetingData);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getUserSessions(String userId) {
        List<Meeting> meetings = meetingRepository.findUserMeetings(userId);
        List<Map<String, Object>> formattedMeetings = new ArrayList<>();

        for (Meeting meeting : meetings) {
            formattedMeetings.add(formatMeetingDetails(meeting));
        }

        return createMap("meetings", formattedMeetings);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSessionDetails(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);

        if (!hasMeetingHistoryAccess(meeting, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are not authorized to view this session");
        }

        return createMap("meeting", formatMeetingDetails(meeting));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMeetingStats(String userId) {
        long monthlyCount = meetingRepository.countByHost_Id(userId);
        return createMap("monthlyCount", monthlyCount);
    }

    private Map<String, Object> formatMeetingDetails(Meeting meeting) {
        User host = meeting.getHost();

        Map<String, Object> hostData = createMap(
                "id", host.getId(),
                "name", host.getName(),
                "email", host.getEmail());

        List<MeetingParticipant> participants =
                participantRepository.findByMeeting_Id(meeting.getId());

        List<Map<String, Object>> participantData = new ArrayList<>();

        for (MeetingParticipant participant : participants) {
            User user = participant.getUser();

            Map<String, Object> userData = user == null ? null : createMap(
                    "id", user.getId(),
                    "email", user.getEmail());

            participantData.add(createMap(
                    "user", userData,
                    "name", participant.getName(),
                    "joined_at", participant.getJoinedAt(),
                    "left_at", participant.getLeftAt()));
        }

        List<MeetingMessage> messages =
                messageRepository.findByMeeting_IdOrderByTimestampAsc(meeting.getId());

        List<Map<String, Object>> messageData = new ArrayList<>();

        for (MeetingMessage message : messages) {
            messageData.add(createMap(
                    "id", message.getId(),
                    "sender_id", message.getSender() == null ? null : message.getSender().getId(),
                    "senderName", message.getSenderName(),
                    "text", message.getText(),
                    "timestamp", message.getTimestamp()));
        }

        return createMap(
                "id", meeting.getId(),
                "meeting_id", meeting.getMeetingId(),
                "title", meeting.getTitle(),
                "status", meeting.getStatus(),
                "organization_id", meeting.getOrganizationId(),
                "created_at", meeting.getCreatedAt(),
                "ended_at", meeting.getEndedAt(),
                "host", hostData,
                "participants", participantData,
                "messages", messageData);
    }

    private boolean hasMeetingHistoryAccess(Meeting meeting, String userId) {
        if (isMeetingHost(meeting, userId)) {
            return true;
        }

        if (meeting.getOrganizationId() != null
                && isApprovedOrganizationMember(meeting.getOrganizationId(), userId)) {
            return true;
        }

        return meetingRepository.findUserMeetings(userId).stream()
                .anyMatch(userMeeting -> userMeeting.getId().equals(meeting.getId()));
    }

    private boolean isApprovedOrganizationMember(Long organizationId, String userId) {
        Optional<OrganizationMember> membership =
                organizationMemberRepository.findByOrganizationIdAndClerkUserId(
                        organizationId, userId);

        return membership.isPresent()
                && "APPROVED".equalsIgnoreCase(membership.get().getStatus());
    }

    private boolean isMeetingHost(Meeting meeting, String userId) {
        return meeting.getHost() != null
                && userId.equals(meeting.getHost().getId());
    }

    private Meeting findMeeting(String meetingId) {
        return meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));
    }

    private void ensureActiveMeeting(Meeting meeting) {
        if ("ended".equalsIgnoreCase(meeting.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Meeting has ended");
        }
    }

    private String generateMeetingId() {
        String chars = "abcdefghijklmnopqrstuvwxyz";
        StringBuilder result = new StringBuilder();

        for (int segment = 0; segment < 3; segment++) {
            if (segment > 0) {
                result.append("-");
            }

            for (int i = 0; i < 3; i++) {
                result.append(chars.charAt((int) (Math.random() * chars.length())));
            }
        }

        return result.toString();
    }

    private Map<String, Object> createMap(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();

        for (int i = 0; i < values.length; i += 2) {
            result.put((String) values[i], values[i + 1]);
        }

        return result;
    }

    public Map<String, Object> endMeeting(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);

        if (!isMeetingHost(meeting, userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only the host can end this meeting");
        }

        if ("ended".equalsIgnoreCase(meeting.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Meeting has already ended");
        }

        OffsetDateTime now = OffsetDateTime.now();

        meeting.setStatus("ended");
        meeting.setEndedAt(now);
        meetingRepository.save(meeting);

        List<MeetingParticipant> participants =
                participantRepository.findByMeeting_IdAndLeftAtIsNull(meeting.getId());

        for (MeetingParticipant participant : participants) {
            participant.setLeftAt(now);
        }

        participantRepository.saveAll(participants);

        return createMap(
                "success", true,
                "message", "Meeting ended successfully",
                "meeting_id", meeting.getMeetingId(),
                "status", meeting.getStatus(),
                "ended_at", meeting.getEndedAt());
    }
}
