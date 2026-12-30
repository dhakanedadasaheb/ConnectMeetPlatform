package com.SpringBoot.ConnectMeetBackend.organization.Entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "organizations")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Organization {
		@Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long id;

	    @Column(nullable = false, length = 150)
	    private String organizationName;

	    @Column(nullable = false, length = 30)
	    private String organizationType;

	    @Column(nullable = false, unique = true, length = 150)
	    private String officialEmail;

	    @Column(nullable = false, length = 100)
	    private String contactPerson;

	    @Column(nullable = false, length = 15)
	    private String phone;

	    @Column(nullable = false, length = 150)
	    private String location;

	    @Column(nullable = false, length = 20)
	    private String status = "PENDING";

	    private LocalDateTime createdAt;
	    private LocalDateTime updatedAt;

	    @PrePersist
	    public void onCreate() {
	        createdAt = LocalDateTime.now();
	        updatedAt = LocalDateTime.now();
	    }

	    @PreUpdate
	    public void onUpdate() {
	        updatedAt = LocalDateTime.now();
	    }
}
