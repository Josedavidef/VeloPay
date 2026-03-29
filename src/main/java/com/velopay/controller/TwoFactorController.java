package com.velopay.controller;

import com.velopay.service.TwoFactorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/2fa")
@RequiredArgsConstructor
public class TwoFactorController {

    private final TwoFactorService twoFactorService;

    @GetMapping("/setup")
    public ResponseEntity<?> setup2FA(Authentication authentication) {
        try {
            if (twoFactorService.is2FAEnabled(authentication.getName())) {
                return ResponseEntity.badRequest().body(Collections.singletonMap("error", "2FA is already enabled"));
            }
            Map<String, String> qrCodeData = twoFactorService.setup2FA(authentication.getName());
            return ResponseEntity.ok(qrCodeData);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/verify-setup")
    public ResponseEntity<?> verifySetup(Authentication authentication, @RequestBody Map<String, String> body) {
        String code = body.get("code");
        boolean isValid = twoFactorService.verifyInitial2FA(authentication.getName(), code);

        if (isValid) {
            return ResponseEntity.ok(Collections.singletonMap("message", "2FA setup successful"));
        } else {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Invalid 2FA code"));
        }
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyLogin(Authentication authentication, @RequestBody Map<String, String> body) {
        String code = body.get("code");
        boolean isValid = twoFactorService.verify2FACode(authentication.getName(), code);

        if (isValid) {
            return ResponseEntity.ok(Collections.singletonMap("message", "2FA code valid"));
        } else {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "Invalid 2FA code"));
        }
    }
}
