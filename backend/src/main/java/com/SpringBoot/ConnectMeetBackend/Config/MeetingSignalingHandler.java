
package com.SpringBoot.ConnectMeetBackend.Config;

import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationMemberRepository;
import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;
import java.util.Optional;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class MeetingSignalingHandler extends TextWebSocketHandler {

    private final ObjectMapper objectMapper;
    private final MeetingRepository meetingRepository;
    private final OrganizationMemberRepository organizationMemberRepository;

    private final Map<String, Map<String, ClientConnection>> rooms =
            new ConcurrentHashMap<>();

    private final Map<String, ClientConnection> connections =
            new ConcurrentHashMap<>();

    private final Map<String, Set<String>> screenSharePermissions =
            new ConcurrentHashMap<>();

    private static final Set<String> LOCAL_ONLY_TOOLS = Set.of(
            "assistant", "summary", "transcription",
            "interactions", "recording", "settings"
    );

    private static final Set<String> SHARED_TOOLS = Set.of(
            "whiteboard", "presentation", "developer", "notes"
    );

    private static final Set<String> SHARED_TOOL_MESSAGES = Set.of(
            "collaboration-tool",
            "whiteboard-draw",
            "whiteboard-clear",
            "shared-notes",
            "shared-code",
            "shared-language",
            "presentation-start",
            "presentation-chunk",
            "presentation-complete",
            "presentation-page",
            "presentation-scroll",
            "presentation-stroke",
            "presentation-undo",
            "presentation-clear",
            "presentation-close"
    );

    private static final int MAX_PRESENTATION_CHUNK_LENGTH = 32768;

    public MeetingSignalingHandler(
            ObjectMapper objectMapper,
            MeetingRepository meetingRepository,
            OrganizationMemberRepository organizationMemberRepository
    ) {
        this.objectMapper = objectMapper;
        this.meetingRepository = meetingRepository;
        this.organizationMemberRepository = organizationMemberRepository;
    }

    private static class ClientConnection {
        private final WebSocketSession session;
        private final String meetingId;
        private final String userId;
        private final String name;
        private final boolean signaling;

        private ClientConnection(
                WebSocketSession session,
                String meetingId,
                String userId,
                String name,
                boolean signaling
        ) {
            this.session = session;
            this.meetingId = meetingId;
            this.userId = userId;
            this.name = name;
            this.signaling = signaling;
        }
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        Object userId = session.getAttributes().get("userId");

        if (userId == null || userId.toString().isBlank()) {
            closeSession(session, CloseStatus.NOT_ACCEPTABLE);
        }
    }

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message
    ) throws Exception {

        Object authenticatedUser = session.getAttributes().get("userId");

        if (authenticatedUser == null || !session.isOpen()) {
            closeSession(session, CloseStatus.NOT_ACCEPTABLE);
            return;
        }

        JsonNode data;

        try {
            data = objectMapper.readTree(message.getPayload());
        } catch (Exception exception) {
            sendError(session, "Invalid WebSocket message");
            return;
        }

        String type = getText(data, "type");
        String meetingId = getText(data, "meetingId");

        if (type == null || meetingId == null || meetingId.isBlank()) {
            sendError(session, "Message type and meetingId are required");
            return;
        }

        String userId = authenticatedUser.toString();

        switch (type) {
            case "join" ->
                    joinRoom(
                            session,
                            meetingId,
                            userId,
                            getText(data, "name"),
                            true
                    );

            case "collaboration-join" ->
                    joinRoom(
                            session,
                            meetingId,
                            userId,
                            getText(data, "name"),
                            false
                    );

            case "leave", "collaboration-leave" ->
                    leaveRoom(session);

            case "screen-share-permission" ->
                    handleScreenSharePermission(session, data);

            case "offer",
                 "answer",
                 "ice-candidate",
                 "participant-media",
                 "screen-share-state",
                 "collaboration-tool",
                 "whiteboard-draw",
                 "whiteboard-clear",
                 "shared-notes",
                 "shared-code",
                 "shared-language",
                 "interaction-reaction",
                 "interaction-hand",
                 "interaction-poll",
                 "presentation-start",
                 "presentation-chunk",
                 "presentation-complete",
                 "presentation-page",
                 "presentation-scroll",
                 "presentation-stroke",
                 "presentation-undo",
                 "presentation-clear",
                 "presentation-close" ->
                    relay(session, data);

            default ->
                    sendError(session, "Unsupported message type");
        }
    }


private synchronized void joinRoom(
        WebSocketSession session,
        String meetingId,
        String userId,
        String name,
        boolean signaling
) throws IOException {
    if (!session.isOpen()) return;

    Meeting meeting = meetingRepository.findByMeetingId(meetingId).orElse(null);

    if (meeting == null) {
        sendError(session, "Meeting not found");
        return;
    }

    if ("ended".equalsIgnoreCase(meeting.getStatus())) {
        sendError(session, "Meeting has ended");
        return;
    }

    if (meeting.getOrganizationId() != null) {
        boolean isHost = meeting.getHost() != null
                && userId.equals(meeting.getHost().getId());

        Optional<OrganizationMember> membership =
                organizationMemberRepository.findByOrganizationIdAndClerkUserId(
                        meeting.getOrganizationId(),
                        userId
                );

        boolean isApprovedMember = membership
                .map(member -> "APPROVED".equalsIgnoreCase(member.getStatus()))
                .orElse(false);

        if (!isHost && !isApprovedMember) {
            sendError(session, "Access denied: Approved organization membership required");
            return;
        }
    }

    leaveRoom(session);

    if (!session.isOpen()) return;

    String participantName = name == null || name.isBlank()
            ? "Participant"
            : name.trim();

    ClientConnection client = new ClientConnection(
            session,
            meetingId,
            userId,
            participantName,
            signaling
    );

    Map<String, ClientConnection> room = rooms.computeIfAbsent(
            meetingId,
            key -> new ConcurrentHashMap<>()
    );

    ArrayNode participantList = objectMapper.createArrayNode();

    for (ClientConnection existing : room.values()) {
        if (existing.signaling
                && !existing.userId.equals(userId)
                && existing.session.isOpen()) {
            ObjectNode participant = objectMapper.createObjectNode();
            participant.put("userId", existing.userId);
            participant.put("name", existing.name);
            participantList.add(participant);
        }
    }

    connections.put(session.getId(), client);
    room.put(session.getId(), client);

    if (signaling) {
        ObjectNode participantsMessage = objectMapper.createObjectNode();
        participantsMessage.put("type", "participants");
        participantsMessage.put("meetingId", meetingId);
        participantsMessage.set("participants", participantList);
        send(session, participantsMessage);

        ObjectNode joinedMessage = createParticipantMessage(
                "participant-joined",
                meetingId,
                userId,
                participantName
        );

        for (ClientConnection existing : room.values()) {
            if (existing == client
                    || !existing.signaling
                    || existing.userId.equals(userId)
                    || !existing.session.isOpen()) {
                continue;
            }
            send(existing.session, joinedMessage);
        }

        if (isMeetingHost(meetingId, userId)) {
            Set<String> permissions = screenSharePermissions.getOrDefault(
                    meetingId,
                    Set.of()
            );

            for (String participantId : permissions) {
                ObjectNode permissionMessage = objectMapper.createObjectNode();
                permissionMessage.put("type", "screen-share-permission");
                permissionMessage.put("meetingId", meetingId);
                permissionMessage.put("senderId", userId);
                permissionMessage.put("targetId", participantId);
                permissionMessage.put("granted", true);
                send(session, permissionMessage);
            }
        }
    }

    ObjectNode response = objectMapper.createObjectNode();
    response.put("type", "joined");
    response.put("meetingId", meetingId);
    response.put("senderId", userId);
    response.put("name", participantName);
    send(session, response);
}

    private void handleScreenSharePermission(
            WebSocketSession session,
            JsonNode data
    ) throws IOException {

        ClientConnection sender = connections.get(session.getId());

        if (sender == null
                || !sender.session.isOpen()
                || !sender.signaling) {
            sendError(session, "Invalid signaling connection");
            return;
        }

        String targetId = getText(data, "targetId");

        if (targetId == null || targetId.isBlank()) {
            sendError(session, "Participant ID is required");
            return;
        }

        if (sender.userId.equals(targetId)) {
            sendError(
                    session,
                    "You cannot change your own permission"
            );
            return;
        }

        if (!isMeetingHost(sender.meetingId, sender.userId)) {
            sendError(
                    session,
                    "Only the meeting host can change permissions"
            );
            return;
        }

        Map<String, ClientConnection> room = rooms.get(sender.meetingId);

        if (room == null) {
            sendError(session, "Meeting room not found");
            return;
        }

        boolean targetConnected = room.values().stream().anyMatch(
                connection ->
                        connection.signaling
                                && connection.userId.equals(targetId)
                                && connection.session.isOpen()
        );

        if (!targetConnected) {
            sendError(session, "Participant is not connected");
            return;
        }

        boolean granted = data.path("granted").asBoolean(false);

        Set<String> permissions =
                screenSharePermissions.computeIfAbsent(
                        sender.meetingId,
                        key -> ConcurrentHashMap.newKeySet()
                );

        if (granted) {
            permissions.add(targetId);
        } else {
            permissions.remove(targetId);
        }

        if (permissions.isEmpty()) {
            screenSharePermissions.remove(
                    sender.meetingId,
                    permissions
            );
        }

        ObjectNode permissionMessage = objectMapper.createObjectNode();

        permissionMessage.put("type", "screen-share-permission");
        permissionMessage.put("meetingId", sender.meetingId);
        permissionMessage.put("senderId", sender.userId);
        permissionMessage.put("targetId", targetId);
        permissionMessage.put("granted", granted);

        for (ClientConnection recipient : room.values()) {
            if (!recipient.signaling || !recipient.session.isOpen()) {
                continue;
            }

            if (recipient.userId.equals(targetId)
                    || isMeetingHost(
                            sender.meetingId,
                            recipient.userId
                    )) {
                send(recipient.session, permissionMessage);
            }
        }

        if (!granted) {
            ObjectNode revokedMessage = objectMapper.createObjectNode();

            revokedMessage.put("type", "screen-share-revoked");
            revokedMessage.put("meetingId", sender.meetingId);
            revokedMessage.put("senderId", sender.userId);
            revokedMessage.put("targetId", targetId);

            ObjectNode stoppedMessage = objectMapper.createObjectNode();

            stoppedMessage.put("type", "screen-share-state");
            stoppedMessage.put("meetingId", sender.meetingId);
            stoppedMessage.put("senderId", targetId);
            stoppedMessage.put("name", "Participant");
            stoppedMessage.put("isScreenSharing", false);

            for (ClientConnection recipient : room.values()) {
                if (!recipient.signaling || !recipient.session.isOpen()) {
                    continue;
                }

                if (recipient.userId.equals(targetId)) {
                    send(recipient.session, revokedMessage);
                } else {
                    send(recipient.session, stoppedMessage);
                }
            }
        }
    }

    private boolean isMeetingHost(String meetingId, String userId) {
        try {
            Meeting meeting = meetingRepository
                    .findByMeetingId(meetingId)
                    .orElse(null);

            if (meeting == null || meeting.getHost() == null) {
                return false;
            }

            return userId.equals(
                    String.valueOf(meeting.getHost().getId())
            );
        } catch (Exception exception) {
            return false;
        }
    }

    private boolean canUseSharedTools(
            String meetingId,
            String userId
    ) {
        if (isMeetingHost(meetingId, userId)) {
            return true;
        }

        return screenSharePermissions
                .getOrDefault(meetingId, Set.of())
                .contains(userId);
    }

    private void relay(
            WebSocketSession session,
            JsonNode data
    ) throws IOException {

        ClientConnection sender = connections.get(session.getId());

        if (sender == null || !sender.session.isOpen()) {
            sendError(
                    session,
                    "Join the meeting before sending messages"
            );
            return;
        }

        Map<String, ClientConnection> room = rooms.get(sender.meetingId);

        if (room == null) return;

        String type = getText(data, "type");
        String targetId = getText(data, "targetId");

        boolean signalingMessage =
                "offer".equals(type)
                        || "answer".equals(type)
                        || "ice-candidate".equals(type)
                        || "participant-media".equals(type)
                        || "screen-share-state".equals(type);

        if (signalingMessage != sender.signaling) {
            sendError(
                    session,
                    "Invalid connection for message type"
            );
            return;
        }

        if (SHARED_TOOL_MESSAGES.contains(type)
                && !canUseSharedTools(
                        sender.meetingId,
                        sender.userId
                )) {

            sendError(
                    session,
                    "Host permission required to use shared meeting tools"
            );
            return;
        }

        if ("collaboration-tool".equals(type)) {
            String tool = getText(data, "tool");

            if (tool != null
                    && !tool.isBlank()
                    && !SHARED_TOOLS.contains(tool)) {

                sendError(session, "Invalid shared meeting tool");
                return;
            }

            if (tool != null && LOCAL_ONLY_TOOLS.contains(tool)) {
                sendError(
                        session,
                        "Personal tools cannot be shared"
                );
                return;
            }
        }

        if ("screen-share-state".equals(type)) {
            boolean sharing =
                    data.path("isScreenSharing").asBoolean(false);

            if (sharing
                    && !canUseSharedTools(
                            sender.meetingId,
                            sender.userId
                    )) {

                sendError(
                        session,
                        "Screen sharing permission not granted by host"
                );
                return;
            }
        }

        if ("presentation-start".equals(type)) {
            String fileName = getText(data, "fileName");
            String fileType = getText(data, "fileType");
            int totalChunks = data.path("totalChunks").asInt(0);

            if (fileName == null
                    || fileName.isBlank()
                    || fileName.length() > 255
                    || fileType == null
                    || !Set.of("pdf", "ppt", "pptx").contains(fileType)
                    || totalChunks < 1
                    || totalChunks > 6000) {

                sendError(
                        session,
                        "Invalid presentation metadata"
                );
                return;
            }
        }

        if ("presentation-chunk".equals(type)) {
            int index = data.path("index").asInt(-1);
            String content = getText(data, "content");

            if (index < 0
                    || content == null
                    || content.isBlank()
                    || content.length() > MAX_PRESENTATION_CHUNK_LENGTH) {

                sendError(session, "Invalid presentation chunk");
                return;
            }
        }

        if ("presentation-page".equals(type)) {
            int page = data.path("page").asInt(0);

            if (page < 1) {
                sendError(session, "Invalid presentation page");
                return;
            }
        }

        if ("presentation-scroll".equals(type)) {
            double ratio = data.path("scrollRatio").asDouble(-1);

            if (!Double.isFinite(ratio) || ratio < 0 || ratio > 1) {
                sendError(
                        session,
                        "Invalid presentation scroll position"
                );
                return;
            }
        }

        ObjectNode outgoing = data.deepCopy();

        outgoing.put("senderId", sender.userId);
        outgoing.put("meetingId", sender.meetingId);
        outgoing.put("name", sender.name);

        for (ClientConnection recipient : room.values()) {
            if (recipient.userId.equals(sender.userId)
                    || !recipient.session.isOpen()
                    || recipient.signaling != sender.signaling) {
                continue;
            }

            if (targetId != null
                    && !targetId.isBlank()
                    && !targetId.equals(recipient.userId)) {
                continue;
            }

            send(recipient.session, outgoing);
        }
    }

    private synchronized void leaveRoom(
            WebSocketSession session
    ) throws IOException {

        ClientConnection client = connections.remove(session.getId());

        if (client == null) return;

        Map<String, ClientConnection> room = rooms.get(client.meetingId);

        if (room == null) return;

        room.remove(session.getId());

        boolean anotherSignalingConnectionExists =
                room.values().stream().anyMatch(connection ->
                        connection.userId.equals(client.userId)
                                && connection.signaling
                );

        if (client.signaling && !anotherSignalingConnectionExists) {
            Set<String> permissions =
                    screenSharePermissions.get(client.meetingId);

            if (permissions != null) {
                permissions.remove(client.userId);

                if (permissions.isEmpty()) {
                    screenSharePermissions.remove(
                            client.meetingId,
                            permissions
                    );
                }
            }

            ObjectNode leftMessage = objectMapper.createObjectNode();

            leftMessage.put("type", "participant-left");
            leftMessage.put("meetingId", client.meetingId);
            leftMessage.put("senderId", client.userId);
            leftMessage.put("name", client.name);

            for (ClientConnection recipient : room.values()) {
                if (recipient.signaling
                        && !recipient.userId.equals(client.userId)
                        && recipient.session.isOpen()) {

                    send(recipient.session, leftMessage);
                }
            }
        }

        if (room.isEmpty()) {
            rooms.remove(client.meetingId, room);
            screenSharePermissions.remove(client.meetingId);
        }
    }

    private ObjectNode createParticipantMessage(
            String type,
            String meetingId,
            String userId,
            String name
    ) {
        ObjectNode message = objectMapper.createObjectNode();

        message.put("type", type);
        message.put("meetingId", meetingId);
        message.put("senderId", userId);
        message.put("name", name);

        return message;
    }

    private void send(
            WebSocketSession session,
            Object data
    ) throws IOException {

        if (session == null || !session.isOpen()) return;

        synchronized (session) {
            if (session.isOpen()) {
                session.sendMessage(
                        new TextMessage(
                                objectMapper.writeValueAsString(data)
                        )
                );
            }
        }
    }

    private void sendError(
            WebSocketSession session,
            String error
    ) throws IOException {

        ObjectNode response = objectMapper.createObjectNode();

        response.put("type", "error");
        response.put("message", error);

        send(session, response);
    }

    private String getText(JsonNode node, String field) {
        JsonNode value = node.get(field);

        if (value == null || value.isNull()) return null;

        return value.asText();
    }

    private void closeSession(
            WebSocketSession session,
            CloseStatus status
    ) {
        try {
            if (session != null && session.isOpen()) {
                session.close(status);
            }
        } catch (IOException ignored) {
        }
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) throws Exception {
        leaveRoom(session);	
    }

    @Override
    public void handleTransportError(
            WebSocketSession session,
            Throwable exception
    ) throws Exception {

        leaveRoom(session);

        if (session.isOpen()) {
            session.close(CloseStatus.SERVER_ERROR);
        }
    }
}
