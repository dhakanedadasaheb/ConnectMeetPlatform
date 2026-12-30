
package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingTranscription;

@Repository
public interface MeetingTranscriptionRepository extends JpaRepository<MeetingTranscription, Long> {

    List<MeetingTranscription> findByMeeting_MeetingIdOrderByCreatedAtAsc(String meetingId);
    
}
