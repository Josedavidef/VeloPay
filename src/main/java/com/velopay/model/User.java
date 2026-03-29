package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User implements Serializable {

    private String id;

    private String name;

    private String email;

    private String username;

    private String password;

    @Builder.Default
    private Double balance = 0.0;

    @Builder.Default
    private String role = "user";

    @Builder.Default
    private Boolean emailVerified = true;

    private String profilePhoto;

    private String googleId;

    @Builder.Default
    private String authProvider = "local";

    private String documentType;
    private String documentNumber;
    private String country;

    private String paymentLink;

    @Builder.Default
    private String theme = "dark";

    @Builder.Default
    private String status = "active";

    private String deletedAt;

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    @Builder.Default
    private Boolean isTwoFactorEnabled = false;

    private String twoFactorSecret;

    @Builder.Default
    private String kycStatus = "none"; // none, pending, verified, rejected

    @Builder.Default
    private Boolean sellerApproved = false;

    @Builder.Default
    private Double commissionBalance = 0.0;
}
