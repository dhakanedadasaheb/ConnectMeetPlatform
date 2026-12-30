
package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import  org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingRecording;

@Repository
public interface MeetingRecordingRepository extends JpaRepository<MeetingRecording, Long> {
    List<MeetingRecording> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<MeetingRecording> findByIdAndUserId(Long id, String userId);
    List<MeetingRecording> findByMeetingIdOrderByCreatedAtDesc(String meetingId);
}
