
package com.SpringBoot.ConnectMeetBackend.organization.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.Entity.Meeting;
import com.SpringBoot.ConnectMeetBackend.Repository.MeetingRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationMemberRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationRepository;

@Service
public class OrganizationMemberService {

    private final OrganizationMemberRepository memberRepository;
    private final OrganizationRepository organizationRepository;
    private final ClerkUserVerificationService clerkUserVerificationService;
    private final MeetingRepository meetingRepository;

    public OrganizationMemberService(
            OrganizationMemberRepository memberRepository,
            OrganizationRepository organizationRepository,
            ClerkUserVerificationService clerkUserVerificationService,
            MeetingRepository meetingRepository) {

        this.memberRepository = memberRepository;
        this.organizationRepository = organizationRepository;
        this.clerkUserVerificationService = clerkUserVerificationService;
        this.meetingRepository = meetingRepository;
    }

    public OrganizationMember registerMember(OrganizationMember member) {

        Organization organization = organizationRepository.findById(member.getOrganizationId())
                .orElseThrow(() -> new RuntimeException("Organization not found"));

        if (!"APPROVED".equals(organization.getStatus())) {
            throw new RuntimeException("This organization is not approved for membership requests");
        }

        if (memberRepository.existsByOrganizationIdAndClerkUserId(
                member.getOrganizationId(), member.getClerkUserId())) {
            throw new RuntimeException("You have already requested or joined this organization");
        }

        member.setRole("MEMBER");
        member.setStatus("PENDING");
        member.setRequestedAt(LocalDateTime.now());
        member.setReviewedAt(null);
        member.setReviewedBy(null);

        return memberRepository.save(member);
    }

    @Transactional
    public OrganizationMember requestMeetingAccess(String meetingId, String clerkUserId) {

        Meeting meeting = meetingRepository.findByMeetingId(meetingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Meeting not found"));

        if (meeting.getOrganizationId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Access requests are only available for organization meetings");
        }

        if ("ended".equalsIgnoreCase(meeting.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Meeting has ended");
        }

        Long organizationId = meeting.getOrganizationId();

        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Organization not found"));

        if (!"APPROVED".equalsIgnoreCase(organization.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Organization is not approved");
        }

        if (meeting.getHost() != null
                && clerkUserId.equals(meeting.getHost().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Meeting host already has access");
        }

        OrganizationMember existing = memberRepository
                .findByOrganizationIdAndClerkUserId(organizationId, clerkUserId)
                .orElse(null);

        if (existing != null) {

            if ("APPROVED".equalsIgnoreCase(existing.getStatus())) {
                return existing;
            }

            if ("PENDING".equalsIgnoreCase(existing.getStatus())) {
                return existing;
            }

            existing.setRole("MEMBER");
            existing.setStatus("PENDING");
            existing.setRequestedAt(LocalDateTime.now());
            existing.setReviewedAt(null);
            existing.setReviewedBy(null);

            return memberRepository.save(existing);
        }

        ClerkUserVerificationService.VerifiedClerkUser verifiedUser =
                clerkUserVerificationService.verifyUser(clerkUserId);

        OrganizationMember member = new OrganizationMember();
        member.setOrganizationId(organizationId);
        member.setClerkUserId(verifiedUser.clerkUserId());
        member.setFullName(verifiedUser.fullName());
        member.setEmail(verifiedUser.email());
        member.setRole("MEMBER");
        member.setStatus("PENDING");
        member.setRequestedAt(LocalDateTime.now());

        return memberRepository.save(member);
    }

    @Transactional
    public OrganizationMember assignFirstAdmin(
            Long organizationId, String clerkUserId, String assignedBy) {

        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new RuntimeException("Organization not found"));

        if (!"APPROVED".equals(organization.getStatus())) {
            throw new RuntimeException("Only approved organizations can receive an admin");
        }

        if (memberRepository.existsByOrganizationIdAndRoleAndStatus(
                organizationId, "ORG_ADMIN", "APPROVED")) {
            throw new RuntimeException("This organization already has an approved admin");
        }

        ClerkUserVerificationService.VerifiedClerkUser verifiedUser =
                clerkUserVerificationService.verifyUser(clerkUserId);

        OrganizationMember member = memberRepository
                .findByOrganizationIdAndClerkUserId(organizationId, clerkUserId)
                .orElseGet(OrganizationMember::new);

        member.setOrganizationId(organizationId);
        member.setClerkUserId(verifiedUser.clerkUserId());
        member.setFullName(verifiedUser.fullName());
        member.setEmail(verifiedUser.email());
        member.setRole("ORG_ADMIN");
        member.setStatus("APPROVED");
        member.setReviewedAt(LocalDateTime.now());
        member.setReviewedBy(assignedBy);

        if (member.getRequestedAt() == null) {
            member.setRequestedAt(LocalDateTime.now());
        }

        return memberRepository.save(member);
    }

    public OrganizationMember getMyOrganization(String clerkUserId) {

        return memberRepository
                .findFirstByClerkUserIdAndRoleAndStatus(
                        clerkUserId, "ORG_ADMIN", "APPROVED")
                .orElseThrow(() -> new RuntimeException(
                        "Approved Organization Admin membership not found"));
    }

    public List<Map<String, Object>> getMyApprovedMemberships(String clerkUserId) {

        List<OrganizationMember> memberships =
                memberRepository.findByClerkUserIdAndStatus(clerkUserId, "APPROVED");

        List<Map<String, Object>> result = new ArrayList<>();

        for (OrganizationMember member : memberships) {

            organizationRepository.findById(member.getOrganizationId())
                    .filter(organization ->
                            "APPROVED".equals(organization.getStatus()))
                    .ifPresent(organization -> {

                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("organizationId", organization.getId());
                        item.put("organizationName", organization.getOrganizationName());
                        item.put("organizationType", organization.getOrganizationType());
                        item.put("role", member.getRole());
                        item.put("status", member.getStatus());

                        result.add(item);
                    });
        }

        return result;
    }

    public List<OrganizationMember> getMembers(
            Long organizationId, String clerkUserId) {

        verifyOrganizationAdmin(organizationId, clerkUserId);

        return memberRepository.findByOrganizationId(organizationId);
    }

    public List<OrganizationMember> getPendingMembers(
            Long organizationId, String clerkUserId) {

        verifyOrganizationAdmin(organizationId, clerkUserId);

        return memberRepository.findByOrganizationIdAndStatus(
                organizationId, "PENDING");
    }

    @Transactional
    public OrganizationMember updateMemberStatus(
            Long memberId, String status, String reviewedBy) {

        if (!List.of("APPROVED", "REJECTED", "INACTIVE").contains(status)) {
            throw new RuntimeException("Invalid member status");
        }

        OrganizationMember member = memberRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Organization member not found"));

        verifyOrganizationAdmin(member.getOrganizationId(), reviewedBy);

        if (member.getClerkUserId().equals(reviewedBy)) {
            throw new RuntimeException("You cannot change your own membership status");
        }

        member.setStatus(status);
        member.setReviewedAt(LocalDateTime.now());
        member.setReviewedBy(reviewedBy);

        return memberRepository.save(member);
    }

    public boolean isApprovedMember(Long organizationId, String clerkUserId) {

        return memberRepository
                .findByOrganizationIdAndClerkUserId(organizationId, clerkUserId)
                .map(member -> "APPROVED".equals(member.getStatus()))
                .orElse(false);
    }

    public boolean isOrganizationAdmin(Long organizationId, String clerkUserId) {

        return memberRepository.existsByOrganizationIdAndClerkUserIdAndRoleAndStatus(
                organizationId, clerkUserId, "ORG_ADMIN", "APPROVED");
    }

    private void verifyOrganizationAdmin(Long organizationId, String clerkUserId) {

        if (!isOrganizationAdmin(organizationId, clerkUserId)) {
            throw new RuntimeException(
                    "Access denied: Approved Organization Admin required");
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getOrganizationDashboard(String clerkUserId) {

        OrganizationMember admin = getMyOrganization(clerkUserId);
        Long organizationId = admin.getOrganizationId();

        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Organization not found"));

        if (!"APPROVED".equalsIgnoreCase(organization.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Organization is not approved");
        }

        Map<String, Object> organizationData = new LinkedHashMap<>();
        organizationData.put("id", organization.getId());
        organizationData.put("organizationName", organization.getOrganizationName());
        organizationData.put("organizationType", organization.getOrganizationType());
        organizationData.put("officialEmail", organization.getOfficialEmail());
        organizationData.put("contactPerson", organization.getContactPerson());
        organizationData.put("phone", organization.getPhone());
        organizationData.put("location", organization.getLocation());
        organizationData.put("status", organization.getStatus());

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalMembers", memberRepository.countByOrganizationId(organizationId));
        stats.put("approvedMembers",
                memberRepository.countByOrganizationIdAndStatus(organizationId, "APPROVED"));
        stats.put("pendingMembers",
                memberRepository.countByOrganizationIdAndStatus(organizationId, "PENDING"));
        stats.put("totalMeetings", meetingRepository.countByOrganizationId(organizationId));
        stats.put("activeMeetings",
                meetingRepository.countByOrganizationIdAndStatus(organizationId, "active"));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("organization", organizationData);
        result.put("stats", stats);

        return result;
    }
}
