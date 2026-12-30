
package com.SpringBoot.ConnectMeetBackend.organization.Repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;

public interface OrganizationMemberRepository extends JpaRepository<OrganizationMember, Long> {
    List<OrganizationMember> findByOrganizationId(Long organizationId);
    List<OrganizationMember> findByOrganizationIdAndStatus(Long organizationId, String status);
    Optional<OrganizationMember> findByOrganizationIdAndClerkUserId(Long organizationId, String clerkUserId);
    Optional<OrganizationMember> findFirstByClerkUserIdAndRoleAndStatus( String clerkUserId, String role, String status);
    List<OrganizationMember> findByClerkUserIdAndStatus(String clerkUserId, String status);
    boolean existsByOrganizationIdAndClerkUserId(Long organizationId, String clerkUserId);
    boolean existsByOrganizationIdAndClerkUserIdAndRoleAndStatus( Long organizationId, String clerkUserId, String role, String status);
    boolean existsByOrganizationIdAndRoleAndStatus( Long organizationId, String role, String status);
    long countByOrganizationId(Long organizationId);
    long countByOrganizationIdAndStatus(Long organizationId, String status);
}
