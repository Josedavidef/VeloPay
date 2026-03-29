package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String sellerId;

    private String name;

    private String description;

    private Double price;

    private String imageUrl;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String imageData; // base64 encoded image from file upload

    private Integer stock; // null = unlimited

    @Builder.Default
    private String status = "active"; // active, paused, deleted

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();

    // Transient field to expose seller info in API responses
    private String sellerName;

    private String sellerUsername;
}
