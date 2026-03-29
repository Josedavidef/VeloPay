package com.velopay.service;

import com.velopay.model.DeviceToken;
import com.velopay.model.User;
import com.velopay.repository.DeviceTokenRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class DeviceVerificationService {

    private final DeviceTokenRepository deviceTokenRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    /**
     * Check if a device is already verified for a user.
     * If not, generate a 6-digit code and send it via email.
     * Returns true if device is known, false if verification is required.
     */
    public boolean isDeviceKnown(String email, String deviceFingerprint) {
        User user = getUserByEmail(email);
        Optional<DeviceToken> existing = deviceTokenRepository
                .findByUserIdAndDeviceFingerprint(user.getId(), deviceFingerprint);

        if (existing.isPresent() && existing.get().getVerified()) {
            return true;
        }
        return false;
    }

    /**
     * Generate and send a 6-digit verification code for a new device.
     */
    public void sendVerificationCode(String email, String deviceFingerprint) {
        User user = getUserByEmail(email);
        String code = generateCode();

        // Remove any existing unverified tokens for this device
        Optional<DeviceToken> existing = deviceTokenRepository
                .findByUserIdAndDeviceFingerprint(user.getId(), deviceFingerprint);
        existing.ifPresent(deviceTokenRepository::delete);

        DeviceToken token = DeviceToken.builder()
                .userId(user.getId())
                .deviceFingerprint(deviceFingerprint)
                .verificationCode(code)
                .verified(false)
                .expiresAt(LocalDateTime.now().plusMinutes(10).toString())
                .build();

        deviceTokenRepository.save(token);

        // Send email with code
        String decryptedEmail = CryptoUtils.decrypt(user.getEmail());
        String decryptedName = user.getName() != null ? CryptoUtils.decrypt(user.getName()) : "Usuario";
        try {
            notificationService.sendDeviceVerificationEmail(decryptedEmail, decryptedName, code);
        } catch (Exception e) {
            // Log but don't fail — in development emails may not send
            System.out.println("Could not send device verification email: " + e.getMessage());
        }
    }

    /**
     * Verify a device with the 6-digit code.
     */
    public boolean verifyDevice(String email, String code, String deviceFingerprint) {
        User user = getUserByEmail(email);
        Optional<DeviceToken> tokenOpt = deviceTokenRepository
                .findByUserIdAndVerificationCode(user.getId(), code);

        if (!tokenOpt.isPresent()) {
            return false;
        }

        DeviceToken token = tokenOpt.get();

        if (token.getExpiresAt() != null && LocalDateTime.parse(token.getExpiresAt()).isBefore(LocalDateTime.now())) {
            return false; // Code expired
        }

        // Mark device as verified
        token.setVerified(true);
        token.setDeviceFingerprint(deviceFingerprint);
        deviceTokenRepository.save(token);
        return true;
    }

    private String generateCode() {
        Random random = new Random();
        int code = 100000 + random.nextInt(900000);
        return String.valueOf(code);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
