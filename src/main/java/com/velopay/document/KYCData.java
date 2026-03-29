package com.velopay.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KYCData {

    @Builder.Default
    private String id = java.util.UUID.randomUUID().toString();

    private String userId; // References Postgres user id
    private String documentFrontUrl;
    private String documentBackUrl;
    private String selfieUrl;

    @Builder.Default
    private String status = "pending"; // pending, approved, rejected

    private String adminNotes;

    // OCR/biometric fields
    private String extractedName;
    private String extractedDocNumber;
    private String matchResult; // match, mismatch, pending
    private String verificationMethod; // manual, ocr, biometric

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();
    private String updatedAt;
}
