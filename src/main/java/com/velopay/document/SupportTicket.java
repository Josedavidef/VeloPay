package com.velopay.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupportTicket {

    @Builder.Default
    private String id = java.util.UUID.randomUUID().toString();

    private String userId; // References Postgres User ID
    private String subject;
    private String message;

    @Builder.Default
    private String status = "open"; // open, closed

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    // Potentially store chat history arrays or attachments in the future
}
