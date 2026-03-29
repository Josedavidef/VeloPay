package com.velopay.service;

import com.velopay.model.PaymentRequest;
import com.velopay.model.User;
import com.velopay.repository.PaymentRequestRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaymentRequestService {

    private final PaymentRequestRepository paymentRequestRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final NotificationService notificationService;

    public List<PaymentRequest> getPendingRequests(String targetEmail) {
        User target = getUserByEmail(targetEmail);
        return paymentRequestRepository.findByTargetIdAndStatusOrderByCreatedAtDesc(target.getId(), "pending");
    }

    public PaymentRequest createRequest(String requesterEmail, String targetUsername, Double amount,
            String description) {
        User requester = getUserByEmail(requesterEmail);
        String encryptedTarget = CryptoUtils.encrypt(targetUsername.toLowerCase());

        User target = userRepository.findByUsername(encryptedTarget)
                .orElseThrow(() -> new RuntimeException("Target user not found"));

        if (requester.getId().equals(target.getId())) {
            throw new RuntimeException("Cannot request money from yourself");
        }

        PaymentRequest request = PaymentRequest.builder()
                .requesterId(requester.getId())
                .targetId(target.getId())
                .amount(amount)
                .description(description)
                .build();

        request = paymentRequestRepository.save(request);

        // Notify target user
        notificationService.createNotification(
                target.getId(),
                "New Payment Request",
                CryptoUtils.decrypt(requester.getName()) + " is requesting $" + amount + " for " + description,
                "alert");

        return request;
    }

    public void respondToRequest(String targetEmail, String requestId, boolean approve) {
        User target = getUserByEmail(targetEmail);

        PaymentRequest request = paymentRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if (!request.getTargetId().equals(target.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        if (!"pending".equals(request.getStatus())) {
            throw new RuntimeException("Request is already " + request.getStatus());
        }

        if (approve) {
            // Re-use wallet transfer logic. Target is sender of funds, Requester is
            // recipient.
            com.velopay.dto.TransferRequest trRequest = new com.velopay.dto.TransferRequest();
            trRequest.setRecipientUsername(CryptoUtils.decrypt(userRepository.findById(request.getRequesterId()).orElse(null).getUsername()));
            trRequest.setAmount(request.getAmount());
            trRequest.setDescription("Payment Request: " + request.getDescription());

            walletService.transfer(CryptoUtils.decrypt(target.getEmail()), trRequest);
            request.setStatus("approved");

            notificationService.createNotification(
                    request.getRequesterId(),
                    "Payment Request Approved",
                    CryptoUtils.decrypt(target.getName()) + " has paid your request.",
                    "success");
        } else {
            request.setStatus("rejected");

            notificationService.createNotification(
                    request.getRequesterId(),
                    "Payment Request Rejected",
                    CryptoUtils.decrypt(target.getName()) + " rejected your payment request.",
                    "warning");
        }

        request.setRespondedAt(LocalDateTime.now().toString());
        paymentRequestRepository.save(request);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
