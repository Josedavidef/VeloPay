package com.velopay.controller;

import com.velopay.dto.AuthResponse;
import com.velopay.dto.LoginRequest;
import com.velopay.dto.RegisterRequest;
import com.velopay.repository.UserRepository;
import com.velopay.service.AuthService;
import com.velopay.service.DeviceVerificationService;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final DeviceVerificationService deviceVerificationService;

    @GetMapping("/check-username/{username}")
    public ResponseEntity<?> checkUsername(@PathVariable String username) {
        boolean exists = userRepository.existsByUsername(CryptoUtils.encrypt(username.toLowerCase()));
        return ResponseEntity.ok(Collections.singletonMap("available", !exists));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request,
                                   @RequestHeader(value = "X-Device-Fingerprint", required = false) String deviceFp) {
        try {
            AuthResponse response = authService.login(request);

            // Check device verification if a fingerprint is provided
            if (deviceFp != null && !deviceFp.isEmpty()) {
                boolean known = deviceVerificationService.isDeviceKnown(request.getEmail(), deviceFp);
                if (!known) {
                    // Send verification code and return partial response
                    deviceVerificationService.sendVerificationCode(request.getEmail(), deviceFp);
                    java.util.Map<String, Object> deviceResp = new java.util.HashMap<>();
                    deviceResp.put("requiresDeviceVerification", true);
                    deviceResp.put("message", "A verification code has been sent to your email");
                    deviceResp.put("email", request.getEmail());
                    return ResponseEntity.ok(deviceResp);
                }
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/auth/verify-device")
    public ResponseEntity<?> verifyDevice(@RequestBody Map<String, String> request) {
        try {
            String email = request.get("email");
            String code = request.get("code");
            String deviceFp = request.get("deviceFingerprint");

            boolean verified = deviceVerificationService.verifyDevice(email, code, deviceFp);
            if (!verified) {
                return ResponseEntity.badRequest()
                        .body(Collections.singletonMap("error", "Invalid or expired verification code"));
            }

            // Now complete login
            LoginRequest loginRequest = new LoginRequest();
            loginRequest.setEmail(email);
            loginRequest.setPassword(request.get("password"));
            AuthResponse response = authService.login(loginRequest);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try {
            AuthResponse response = authService.register(request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
