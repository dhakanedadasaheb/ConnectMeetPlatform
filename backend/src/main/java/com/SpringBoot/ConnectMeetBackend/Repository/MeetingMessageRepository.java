package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.MeetingMessage;

@Repository
public interface MeetingMessageRepository extends JpaRepository<MeetingMessage, Long> {
    List<MeetingMessage> findByMeeting_IdOrderByTimestampAsc(Long meetingId);
    List<MeetingMessage> findBySender_Id(String senderId);
}