package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.io.Serializable;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Transaction implements Serializable {

    private String id;

    @JsonIgnore
    private String userId;

    private String type; // e.g., deposit, withdrawal, transfer

    private Double amount;

    private String description;

    @Builder.Default
    private String date = java.time.LocalDateTime.now().toString();

    @JsonIgnore
    private String relatedUserId;

    private String transactionReference;

    @JsonProperty("payment_method")
    private String paymentMethod;
    @JsonProperty("related_user_name")
    private String relatedUserName;
    @JsonProperty("related_user_username")
    private String relatedUserUsername;
    private String cardLast4;
    private String movementType;

    private String stripePaymentIntentId;

    private String paymentStatus;
}
