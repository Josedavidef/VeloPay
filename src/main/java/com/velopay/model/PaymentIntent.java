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
public class PaymentIntent implements Serializable {

    private String id;

    private String userId;

    private String stripePaymentIntentId;

    private Double amount;

    @Builder.Default
    private String status = "pending";

    @Builder.Default
    private Boolean credited = false;

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();
}
