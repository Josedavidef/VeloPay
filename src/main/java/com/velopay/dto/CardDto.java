package com.velopay.dto;

import lombok.Data;

@Data
public class CardDto {
    private String id;
    private String holder;
    private String number;
    private String expiry;

    @com.fasterxml.jackson.annotation.JsonProperty("cardHolder")
    public String getCardHolder() { return holder; }

    @com.fasterxml.jackson.annotation.JsonProperty("cardNumber")
    public String getCardNumber() { return number; }
}
