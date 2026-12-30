
package com.SpringBoot.ConnectMeetBackend.organization.Controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationMemberRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Service.OrganizationService;
import com.SpringBoot.ConnectMeetBackend.organization.Service.SuperAdminService;

@RestController
@RequestMapping("/api/organizations")
@CrossOrigin(origins = "http://localhost:5173")
public class OrganizationController {

    private final OrganizationService organizationService;
    private final SuperAdminService superAdminService;
    private final OrganizationMemberRepository organizationMemberRepository;

    public OrganizationController(
            OrganizationService organizationService,
            SuperAdminService superAdminService,
            OrganizationMemberRepository organizationMemberRepository) {
        this.organizationService = organizationService;
        this.superAdminService = superAdminService;
        this.organizationMemberRepository = organizationMemberRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<Organization> registerOrganization(
            @RequestBody Organization organization) {
        Organization savedOrganization =
                organizationService.registerOrganization(organization);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedOrganization);
    }

    @GetMapping
    public ResponseEntity<?> getAllOrganizations() {
        try {
            superAdminService.getCurrentSuperAdminId();
            return ResponseEntity.ok(organizationService.getAllOrganizations());
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingOrganizations() {
        try {
            superAdminService.getCurrentSuperAdminId();
            return ResponseEntity.ok(organizationService.getPendingOrganizations());
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<?> getDashboardStats() {
        try {
            superAdminService.getCurrentSuperAdminId();

            List<Organization> organizations =
                    organizationService.getAllOrganizations();

            long totalOrganizations = organizations.size();
            long approvedOrganizations = organizations.stream()
                    .filter(org -> "APPROVED".equalsIgnoreCase(org.getStatus()))
                    .count();
            long pendingOrganizations = organizations.stream()
                    .filter(org -> "PENDING".equalsIgnoreCase(org.getStatus()))
                    .count();
            long rejectedOrganizations = organizations.stream()
                    .filter(org -> "REJECTED".equalsIgnoreCase(org.getStatus()))
                    .count();

            long totalMembers = organizations.stream()
                    .filter(org -> "APPROVED".equalsIgnoreCase(org.getStatus()))
                    .mapToLong(org -> organizationMemberRepository
                            .findByOrganizationIdAndStatus(org.getId(), "APPROVED")
                            .size())
                    .sum();

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalOrganizations", totalOrganizations);
            stats.put("activeOrganizations", approvedOrganizations);
            stats.put("pendingRequests", pendingOrganizations);
            stats.put("rejectedOrganizations", rejectedOrganizations);
            stats.put("totalMembers", totalMembers);

            return ResponseEntity.ok(stats);

        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateOrganizationStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        try {
            superAdminService.getCurrentSuperAdminId();

            String status = request.get("status");

            if (status == null || status.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Organization status is required"));
            }

            Organization updatedOrganization =
                    organizationService.updateOrganizationStatus(
                            id, status.toUpperCase());

            return ResponseEntity.ok(updatedOrganization);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
