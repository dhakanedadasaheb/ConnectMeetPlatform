
package com.SpringBoot.ConnectMeetBackend.organization.Service;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class SuperAdminService {

    public String getCurrentSuperAdminId() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new RuntimeException("Authenticated user not found");
        }

        Map<String, Object> metadata = jwt.getClaim("metadata");

        String role = metadata == null ? null : (String) metadata.get("role");

        if (!"SUPER_ADMIN".equals(role)) {
            throw new RuntimeException("Access denied: Super Admin required");
        }

        return jwt.getSubject();
    }
}
