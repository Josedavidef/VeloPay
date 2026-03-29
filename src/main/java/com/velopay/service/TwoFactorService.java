package com.velopay.service;

import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.QrGenerationException;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.qr.QrGenerator;
import dev.samstevens.totp.qr.ZxingPngQrGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import dev.samstevens.totp.time.TimeProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Map;

import static dev.samstevens.totp.util.Utils.getDataUriForImage;

@Service
@RequiredArgsConstructor
public class TwoFactorService {

    private final UserRepository userRepository;

    public Map<String, String> setup2FA(String email) throws QrGenerationException {
        User user = getUserByEmail(email);

        SecretGenerator secretGenerator = new DefaultSecretGenerator();
        String secret = secretGenerator.generate();

        user.setTwoFactorSecret(secret);
        userRepository.save(user);

        QrData data = new QrData.Builder()
                .label(CryptoUtils.decrypt(user.getEmail()))
                .secret(secret)
                .issuer("VeloPay")
                .algorithm(HashingAlgorithm.SHA1)
                .digits(6)
                .period(30)
                .build();

        QrGenerator generator = new ZxingPngQrGenerator();
        byte[] imageData = generator.generate(data);
        String mimeType = generator.getImageMimeType();

        String dataUri = getDataUriForImage(imageData, mimeType);

        return Collections.singletonMap("qrCodeUri", dataUri);
    }

    public boolean verifyInitial2FA(String email, String code) {
        User user = getUserByEmail(email);

        TimeProvider timeProvider = new SystemTimeProvider();
        CodeVerifier verifier = new DefaultCodeVerifier(new dev.samstevens.totp.code.DefaultCodeGenerator(),
                timeProvider);

        if (verifier.isValidCode(user.getTwoFactorSecret(), code)) {
            user.setIsTwoFactorEnabled(true);
            userRepository.save(user);
            return true;
        }
        return false;
    }

    public boolean is2FAEnabled(String email) {
        User user = getUserByEmail(email);
        return user.getIsTwoFactorEnabled();
    }

    public boolean verify2FACode(String email, String code) {
        User user = getUserByEmail(email);

        TimeProvider timeProvider = new SystemTimeProvider();
        CodeVerifier verifier = new DefaultCodeVerifier(new dev.samstevens.totp.code.DefaultCodeGenerator(),
                timeProvider);

        return verifier.isValidCode(user.getTwoFactorSecret(), code);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
