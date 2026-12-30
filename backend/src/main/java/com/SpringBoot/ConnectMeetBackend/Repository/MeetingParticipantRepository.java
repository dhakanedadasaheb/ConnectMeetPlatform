
package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingParticipant;

@Repository
public interface MeetingParticipantRepository extends JpaRepository<MeetingParticipant, Long> {

    List<MeetingParticipant> findByMeeting_Id(Long meetingId);
    List<MeetingParticipant> findByUser_Id(String userId);
    boolean existsByMeeting_IdAndUser_Id(Long meetingId, String userId);
    long countByMeeting_Id(Long meetingId);
    boolean existsByMeeting_IdAndUser_IdAndLeftAtIsNull(Long meetingId, String userId);
    Optional<MeetingParticipant> findByMeeting_IdAndUser_IdAndLeftAtIsNull(Long meetingId, String userId);
    List<MeetingParticipant> findByMeeting_IdAndLeftAtIsNull(Long meetingId);
    boolean existsByMeeting_MeetingIdAndUser_IdAndLeftAtIsNull(String meetingId, String userId );
}
