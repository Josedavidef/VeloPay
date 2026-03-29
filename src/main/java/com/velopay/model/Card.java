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
public class Card implements Serializable {

    private String id;

    private String userId;

    private String cardNumber; // Encrypted in DB

    private String cardHolder; // Encrypted in DB

    private String expiry;

    @Builder.Default
    private Double balance = 1000000.0;
}
