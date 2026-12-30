
package com.SpringBoot.ConnectMeetBackend.organization.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.SpringBoot.ConnectMeetBackend.organization.Entity.Organization;

import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {
    Optional<Organization> findByOfficialEmail(String officialEmail);
    List<Organization> findByStatus(String status);
    boolean existsByOfficialEmail(String officialEmail);
}
