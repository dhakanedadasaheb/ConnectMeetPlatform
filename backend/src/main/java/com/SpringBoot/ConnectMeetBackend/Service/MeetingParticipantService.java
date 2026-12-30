
package com.SpringBoot.ConnectMeetBackend.Service;

import java.time.OffsetDateTime;
import java.util.List;

import org.hibernate.Hibernate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingParticipant;
import com.SpringBoot.ConnectMeetBackend.Entity.User;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingParticipantRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.UserRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationMemberRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MeetingParticipantService {

    private final MeetingParticipantRepository participantRepository;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository organizationMemberRepository;

    @Transactional
    public MeetingParticipant joinMeeting(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);
        ensureActiveMeeting(meeting);
        ensureOrganizationAccess(meeting, userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return participantRepository
                .findByMeeting_IdAndUser_IdAndLeftAtIsNull(meeting.getId(), userId)
                .map(participant -> {
                    Hibernate.initialize(participant.getUser());
                    return participant;
                })
                .orElseGet(() -> {
                    MeetingParticipant participant = MeetingParticipant.builder()
                            .meeting(meeting)
                            .user(user)
                            .name(user.getName())
                            .build();

                    return participantRepository.save(participant);
                });
    }

    @Transactional(readOnly = true)
    public List<MeetingParticipant> getParticipants(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);
        ensureParticipantListAccess(meeting, userId);

        List<MeetingParticipant> participants =
                participantRepository.findByMeeting_IdAndLeftAtIsNull(meeting.getId());

        for (MeetingParticipant participant : participants) {
            Hibernate.initialize(participant.getUser());
        }

        return participants;
    }

    @Transactional
    public void leaveMeeting(String meetingId, String userId) {
        Meeting meeting = findMeeting(meetingId);

        MeetingParticipant participant = participantRepository
                .findByMeeting_IdAndUser_IdAndLeftAtIsNull(meeting.getId(), userId)
                .orElse(null);

        if (participant == null) {
            return;
        }

        participant.setLeftAt(OffsetDateTime.now());
        participantRepository.save(participant);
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

    private void ensureOrganizationAccess(Meeting meeting, String userId) {
        if (meeting.getOrganizationId() == null) {
            return;
        }

        Organization organization = organizationRepository.findById(meeting.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Organization not found"));

        if (!"APPROVED".equalsIgnoreCase(organization.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Organization is not approved");
        }

        if (isHost(meeting, userId)) {
            return;
        }

        OrganizationMember membership = organizationMemberRepository
                .findByOrganizationIdAndClerkUserId(meeting.getOrganizationId(), userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Organization membership required"));

        if (!"APPROVED".equalsIgnoreCase(membership.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Your organization membership is not approved");
        }
    }

    private void ensureParticipantListAccess(Meeting meeting, String userId) {
        if (isHost(meeting, userId)) {
            return;
        }

        if (meeting.getOrganizationId() != null) {
            ensureOrganizationAccess(meeting, userId);
            return;
        }

        boolean activeParticipant =
                participantRepository.existsByMeeting_IdAndUser_IdAndLeftAtIsNull(
                        meeting.getId(), userId);

        if (!activeParticipant) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not an active meeting participant");
        }
    }

    private boolean isHost(Meeting meeting, String userId) {
        return meeting.getHost() != null
                && userId.equals(meeting.getHost().getId());
    }
}
