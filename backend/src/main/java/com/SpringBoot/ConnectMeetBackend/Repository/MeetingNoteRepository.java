
package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingNote;

@Repository
public interface MeetingNoteRepository extends JpaRepository<MeetingNote, Long> {

    Optional<MeetingNote> findByMeeting_Id(Long meetingId);
    List<MeetingNote> findByMeeting_IdInOrderByUpdatedAtDesc(List<Long> meetingIds);
}
