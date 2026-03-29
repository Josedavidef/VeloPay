package com.velopay.service;

import com.velopay.document.KYCData;
import com.velopay.model.User;
import com.velopay.repository.KYCDataRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class KYCService {

    private final KYCDataRepository kycDataRepository;
    private final UserRepository userRepository;

    public KYCData getKYCStatus(String email) {
        User user = getUserByEmail(email);
        return kycDataRepository.findByUserId(user.getId())
                .orElse(null);
    }

    public KYCData submitKYC(String email, String idFront, String idBack, String selfie) {
        User user = getUserByEmail(email);

        KYCData kycData = kycDataRepository.findByUserId(user.getId())
                .orElse(KYCData.builder()
                        .userId(user.getId())
                        .build());

        kycData.setDocumentFrontUrl(idFront);
        kycData.setDocumentBackUrl(idBack);
        kycData.setSelfieUrl(selfie);
        kycData.setStatus("pending");
        kycData.setUpdatedAt(LocalDateTime.now().toString());

        return kycDataRepository.save(kycData);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
