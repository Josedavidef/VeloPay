package com.velopay.dto;

import lombok.Data;

@Data
public class RegisterRequest {
    private String name;
    private String email;
    private String username;
    private String password;
    private String documentType;
    private String documentNumber;
    private String country;
}
