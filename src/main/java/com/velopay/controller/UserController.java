package com.velopay.controller;

import com.velopay.dto.AuthResponse;
import com.velopay.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/profile")
    public ResponseEntity<AuthResponse.UserDto> getProfile(Authentication authentication) {
        return ResponseEntity.ok(userService.getProfile(authentication.getName()));
    }

    @GetMapping("/search/{username}")
    public ResponseEntity<?> searchUser(@PathVariable String username) {
        try {
            return ResponseEntity.ok(userService.searchUser(username));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PutMapping("/update")
    public ResponseEntity<?> updateProfile(Authentication authentication, @RequestBody Map<String, String> body) {
        try {
            AuthResponse.UserDto updatedUser = userService.updateProfile(authentication.getName(), body);
            return ResponseEntity.ok(updatedUser);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PutMapping("/profile-photo")
    public ResponseEntity<?> updateProfilePhoto(Authentication authentication, @RequestBody Map<String, String> body) {
        try {
            String photoUrl = body.get("profile_photo");
            AuthResponse.UserDto updatedUser = userService.updateProfilePhoto(authentication.getName(), photoUrl);
            return ResponseEntity.ok(updatedUser);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @DeleteMapping("/profile-photo")
    public ResponseEntity<?> deleteProfilePhoto(Authentication authentication) {
        try {
            userService.deleteProfilePhoto(authentication.getName());
            return ResponseEntity.ok(Collections.singletonMap("message", "Profile photo deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping("/me/qr")
    public ResponseEntity<?> getMyQR(Authentication authentication) {
        try {
            AuthResponse.UserDto profile = userService.getProfile(authentication.getName());
            String username = profile.getUsername();
            String payLink = "/pay.html?u=" + username;

            Map<String, String> result = new java.util.HashMap<>();
            result.put("qr_url", payLink);
            result.put("link", payLink);
            result.put("username", username);

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
