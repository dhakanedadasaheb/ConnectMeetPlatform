
package com.SpringBoot.ConnectMeetBackend.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Entity.MeetingMessage;
import com.SpringBoot.ConnectMeetBackend.Entity.User;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingMessageRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.Repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class MeetingMessageService {

    private final MeetingMessageRepository messageRepository;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;

    public Map<String, Object> sendMessage(
            String meetingId, String userId, String text) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));

        if ("ended".equalsIgnoreCase(meeting.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Meeting has ended");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (text == null || text.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Message cannot be empty");
        }

        MeetingMessage message = MeetingMessage.builder()
                .meeting(meeting)
                .sender(user)
                .senderName(user.getName())
                .text(text.trim())
                .build();

        message = messageRepository.save(message);

        return createMessageMap(message);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMessages(String meetingId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));

        List<MeetingMessage> messages =
                messageRepository.findByMeeting_IdOrderByTimestampAsc(meeting.getId());

        return messages.stream()
                .map(this::createMessageMap)
                .toList();
    }

    private Map<String, Object> createMessageMap(MeetingMessage message) {

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("id", message.getId());
        result.put("sender_id",
                message.getSender() == null ? null : message.getSender().getId());
        result.put("senderName", message.getSenderName());
        result.put("text", message.getText());
        result.put("timestamp", message.getTimestamp());

        return result;
    }
}
