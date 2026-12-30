
package com.SpringBoot.ConnectMeetBackend.organization.Service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;
import com.SpringBoot.ConnectMeetBackend.organization.Repository.OrganizationRepository;

@Service
public class OrganizationService {
    private final OrganizationRepository organizationRepository;
    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    public Organization registerOrganization(Organization organization) {
        if (organizationRepository.existsByOfficialEmail(organization.getOfficialEmail())) {
            throw new RuntimeException("Organization email already registered");
        }
        organization.setStatus("PENDING");
        return organizationRepository.save(organization);
    }

    public List<Organization> getAllOrganizations() {
        return organizationRepository.findAll();
    }

    public List<Organization> getPendingOrganizations() {
        return organizationRepository.findByStatus("PENDING");
    }

    public Organization updateOrganizationStatus(Long id, String status) {
        Organization organization = organizationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Organization not found"));
        if (!status.equals("APPROVED") && !status.equals("REJECTED")) {
            throw new RuntimeException("Invalid organization status");
        }
        if (!organization.getStatus().equals("PENDING")) {
            throw new RuntimeException("Only pending organizations can be updated");
        }
        organization.setStatus(status);
        return organizationRepository.save(organization);
    }
}
