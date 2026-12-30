
package com.SpringBoot.ConnectMeetBackend.organization.Controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.SpringBoot.ConnectMeetBackend.organization.Entity.OrganizationMember;
import com.SpringBoot.ConnectMeetBackend.organization.Service.ClerkUserService;
import com.SpringBoot.ConnectMeetBackend.organization.Service.OrganizationMemberService;
import com.SpringBoot.ConnectMeetBackend.organization.Service.SuperAdminService;

@RestController
@RequestMapping("/api/organization-members")
@CrossOrigin(origins = "http://localhost:5173")
public class OrganizationMemberController {

    private final OrganizationMemberService memberService;
    private final ClerkUserService clerkUserService;
    private final SuperAdminService superAdminService;

    public OrganizationMemberController(
            OrganizationMemberService memberService,
            ClerkUserService clerkUserService,
            SuperAdminService superAdminService) {

        this.memberService = memberService;
        this.clerkUserService = clerkUserService;
        this.superAdminService = superAdminService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerMember(@RequestBody OrganizationMember member) {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();
            member.setClerkUserId(clerkUserId);

            OrganizationMember savedMember = memberService.registerMember(member);

            return ResponseEntity.status(HttpStatus.CREATED).body(savedMember);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/meeting/{meetingId}/request-access")
    public ResponseEntity<?> requestMeetingAccess(
            @PathVariable String meetingId) {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            OrganizationMember member =
                    memberService.requestMeetingAccess(meetingId, clerkUserId);

            Map<String, Object> response = Map.of(
                    "success", true,
                    "status", member.getStatus(),
                    "message", "APPROVED".equalsIgnoreCase(member.getStatus())
                            ? "You are already an approved member"
                            : "Access request submitted successfully",
                    "membership", member
            );

            return ResponseEntity.ok(response);

        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .body(Map.of("message",
                            e.getReason() == null ? "Request failed" : e.getReason()));

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            e.getMessage() == null ? "Request failed" : e.getMessage()));
        }
    }

    @PostMapping("/organization/{organizationId}/assign-admin")
    public ResponseEntity<?> assignAdmin(
            @PathVariable Long organizationId,
            @RequestBody Map<String, String> request) {

        try {
            String assignedBy = superAdminService.getCurrentSuperAdminId();
            String clerkUserId = request.get("clerkUserId");

            if (clerkUserId == null || clerkUserId.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Clerk User ID is required"));
            }

            OrganizationMember member = memberService.assignFirstAdmin(
                    organizationId, clerkUserId, assignedBy);

            return ResponseEntity.ok(member);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/my-organization")
    public ResponseEntity<?> getMyOrganization() {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            return ResponseEntity.ok(memberService.getMyOrganization(clerkUserId));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/my-membership")
    public ResponseEntity<?> getMyMembership() {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            return ResponseEntity.ok(
                    memberService.getMyApprovedMemberships(clerkUserId));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            return ResponseEntity.ok(
                    memberService.getOrganizationDashboard(clerkUserId));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/organization/{organizationId}")
    public ResponseEntity<?> getMembers(@PathVariable Long organizationId) {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            List<OrganizationMember> members =
                    memberService.getMembers(organizationId, clerkUserId);

            return ResponseEntity.ok(members);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/organization/{organizationId}/pending")
    public ResponseEntity<?> getPendingMembers(@PathVariable Long organizationId) {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            List<OrganizationMember> members =
                    memberService.getPendingMembers(organizationId, clerkUserId);

            return ResponseEntity.ok(members);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{memberId}/status")
    public ResponseEntity<?> updateMemberStatus(
            @PathVariable Long memberId,
            @RequestParam String status) {

        try {
            String clerkUserId = clerkUserService.getCurrentClerkUserId();

            OrganizationMember member = memberService.updateMemberStatus(
                    memberId, status, clerkUserId);

            return ResponseEntity.ok(member);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
