
package com.SpringBoot.ConnectMeetBackend.Service;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingRecording;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingParticipantRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRecordingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.UserRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Service.OrganizationMemberService;

@Service
public class MeetingRecordingService {
    private final CloudinaryRecordingService cloudinaryService;
    private final MeetingRecordingRepository recordingRepository;
    private final MeetingRepository meetingRepository;
    private final MeetingParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final OrganizationMemberService organizationMemberService;

    public MeetingRecordingService(
            CloudinaryRecordingService cloudinaryService,
            MeetingRecordingRepository recordingRepository,
            MeetingRepository meetingRepository,
            MeetingParticipantRepository participantRepository,
            UserRepository userRepository,
            OrganizationMemberService organizationMemberService) {
        this.cloudinaryService = cloudinaryService;
        this.recordingRepository = recordingRepository;
        this.meetingRepository = meetingRepository;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
        this.organizationMemberService = organizationMemberService;
    }

    @Transactional
    public MeetingRecording uploadRecording(
            String meetingId,
            String userId,
            String title,
            Long durationSeconds,
            MultipartFile file) throws IOException {
        Meeting meeting = meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meeting not found"));

        if (meeting.getHost() == null || !userId.equals(meeting.getHost().getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the meeting host can upload recordings");
        }

        var user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Map<?, ?> uploaded = cloudinaryService.uploadRecording(file);

        try {
            MeetingRecording recording = MeetingRecording.builder()
                    .meetingId(meetingId)
                    .userId(userId)
                    .title(title == null || title.isBlank() ? meeting.getTitle() : title)
                    .fileName(file.getOriginalFilename() == null ? "recording" : file.getOriginalFilename())
                    .fileUrl((String) uploaded.get("secure_url"))
                    .storageKey((String) uploaded.get("public_id"))
                    .durationSeconds(durationSeconds)
                    .fileSize(file.getSize())
                    .contentType(file.getContentType())
                    .createdAt(OffsetDateTime.now())
                    .build();

            return recordingRepository.save(recording);
        } catch (Exception e) {
            Object publicId = uploaded.get("public_id");
            if (publicId != null) {
                try {
                    cloudinaryService.deleteRecording(publicId.toString());
                } catch (IOException ignored) {
                }
            }
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public List<MeetingRecording> getMyRecordings(String userId) {
        return recordingRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public MeetingRecording getRecording(Long recordingId, String userId) {
        MeetingRecording recording = recordingRepository.findById(recordingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recording not found"));

        verifyAccess(recording, userId);
        return recording;
    }

    @Transactional
    public void deleteRecording(Long recordingId, String userId) throws IOException {
        MeetingRecording recording = recordingRepository.findById(recordingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recording not found"));

        Meeting meeting = meetingRepository.findByMeetingId(recording.getMeetingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meeting not found"));

        boolean owner = userId.equals(recording.getUserId());
        boolean host = meeting.getHost() != null && userId.equals(meeting.getHost().getId());
        boolean organizationAdmin = meeting.getOrganizationId() != null
                && organizationMemberService.isOrganizationAdmin(meeting.getOrganizationId(), userId);

        if (!owner && !host && !organizationAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot delete this recording");
        }

        cloudinaryService.deleteRecording(recording.getStorageKey());
        recordingRepository.delete(recording);
    }

    private void verifyAccess(MeetingRecording recording, String userId) {
        Meeting meeting = meetingRepository.findByMeetingId(recording.getMeetingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meeting not found"));

        boolean owner = userId.equals(recording.getUserId());
        boolean host = meeting.getHost() != null && userId.equals(meeting.getHost().getId());
        boolean participant = participantRepository.existsByMeeting_IdAndUser_Id(meeting.getId(), userId);

        boolean approvedOrganizationMember = meeting.getOrganizationId() != null
                && organizationMemberService.isApprovedMember(meeting.getOrganizationId(), userId);

        if (!owner && !host && !participant && !approvedOrganizationMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this recording");
        }
    }
}
