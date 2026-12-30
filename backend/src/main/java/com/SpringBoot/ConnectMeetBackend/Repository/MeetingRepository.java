
package com.SpringBoot.ConnectMeetBackend.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;

@Repository
public interface MeetingRepository extends JpaRepository<Meeting, Long> {

    Optional<Meeting> findByMeetingId(String meetingId);
    boolean existsByMeetingId(String meetingId);
    long countByHost_Id(String userId);
    @Query("""
        SELECT DISTINCT m
        FROM Meeting m
        LEFT JOIN MeetingParticipant mp ON mp.meeting = m
        WHERE m.host.id = :userId
           OR mp.user.id = :userId
        ORDER BY m.createdAt DESC
    """)
    List<Meeting> findUserMeetings(@Param("userId") String userId);
    long countByOrganizationId(Long organizationId);
    long countByOrganizationIdAndStatus(Long organizationId, String status);
}
