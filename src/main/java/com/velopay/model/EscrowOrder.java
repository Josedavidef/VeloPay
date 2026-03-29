package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EscrowOrder {

    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String buyerId;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String sellerId;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String productId;

    private Double amount;

    private Double commission; // 2% of amount

    @Builder.Default
    private Integer quantity = 1;

    private String confirmationPin; // 6-digit PIN for seller to claim funds
    
    // Razón de rechazo o cancelación
    private String rejectionReason;

    // held, released, refund_requested, refunded, cancelled
    @Builder.Default
    private String status = "held";

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    private String releasedAt;
    private String refundedAt;

    // Transient fields for API response
    private String buyerName;
    private String sellerName;
    private String productName;
}
