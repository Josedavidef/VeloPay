package com.velopay.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Builder.Default
    private String id = java.util.UUID.randomUUID().toString();

    private String userId; // References Postgres User ID
    private String title;
    private String message;
    private String type; // info, alert, success, warning

    @Builder.Default
    private Boolean isRead = false;

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();
}
