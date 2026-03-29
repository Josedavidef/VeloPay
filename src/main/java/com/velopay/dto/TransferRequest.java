package com.velopay.dto;

import lombok.Data;

@Data
public class TransferRequest {
    private String recipientUsername; // or phone, email
    private Double amount;
    private String description;
}
