package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeviceToken {

    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String userId;

    private String deviceFingerprint; // hash of user-agent + screen info
    private String verificationCode;  // 6-digit code

    @Builder.Default
    private Boolean verified = false;

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    private String expiresAt;   // code expiration
}
