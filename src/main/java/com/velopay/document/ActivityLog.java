package com.velopay.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityLog {

    @Builder.Default
    private String id = java.util.UUID.randomUUID().toString();

    private String userId; // References Postgres User ID
    private String action; // e.g., "LOGIN", "WITHDRAWAL", "FAILED_LOGIN"
    private String details;
    private String ipAddress;
    private String userAgent;

    @Builder.Default
    private String timestamp = java.time.LocalDateTime.now().toString();
}
