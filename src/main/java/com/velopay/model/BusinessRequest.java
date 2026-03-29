package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessRequest {

    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String userId;

    private String businessName;
    private String businessDescription;

    @Builder.Default
    private String status = "pending"; // pending, approved, rejected

    @Builder.Default
    private String requestedAt = java.time.LocalDateTime.now().toString();

    private String reviewedAt;
    private String adminNotes;
}
