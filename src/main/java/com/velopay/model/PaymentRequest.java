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
public class PaymentRequest implements Serializable {

    private String id;

    private String requesterId;

    private String targetId;

    private Double amount;

    private String description;

    @Builder.Default
    private String status = "pending"; // pending, approved, rejected, cancelled

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    private String respondedAt;
}
