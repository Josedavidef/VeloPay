package com.velopay.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pocket {
    private String id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    private String userId;

    private String name;
    private Double balance;
}
