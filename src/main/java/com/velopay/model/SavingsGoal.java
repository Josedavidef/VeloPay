package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavingsGoal {

    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String userId;

    private String name;

    private Double targetAmount;

    @Builder.Default
    private Double currentAmount = 0.0;

    private String deadline;

    @Builder.Default
    private String status = "active"; // active, completed, cancelled

    @Builder.Default
    private String createdAt = java.time.LocalDateTime.now().toString();
}
