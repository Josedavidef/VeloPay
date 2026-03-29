package com.velopay.dto;

import com.velopay.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AuthResponse {
    private String token;
    private UserDto user;
    private String message;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class UserDto {
        private String id;
        private String name;
        private String email;
        private String username;
        private String role;
        private Double balance;
        @com.fasterxml.jackson.annotation.JsonProperty("profile_photo")
        private String profilePhoto;
        private String authProvider;
        private String status;
        private String country;
        @com.fasterxml.jackson.annotation.JsonProperty("document_number")
        private String documentNumber;
        @com.fasterxml.jackson.annotation.JsonProperty("document_type")
        private String documentType;

        public static UserDto fromEntity(User user) {
            return UserDto.builder()
                    .id(user.getId())
                    .name(user.getName())
                    .email(user.getEmail())
                    .username(user.getUsername())
                    .role(user.getRole())
                    .balance(user.getBalance())
                    .profilePhoto(user.getProfilePhoto())
                    .authProvider(user.getAuthProvider())
                    .status(user.getStatus())
                    .country(user.getCountry())
                    .documentNumber(user.getDocumentNumber())
                    .documentType(user.getDocumentType())
                    .build();
        }
    }
}
