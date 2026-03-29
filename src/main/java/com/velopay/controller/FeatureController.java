package com.velopay.controller;

import com.velopay.document.KYCData;
import com.velopay.document.Notification;
import com.velopay.document.SupportTicket;
import com.velopay.service.KYCService;
import com.velopay.service.NotificationService;
import com.velopay.service.SupportTicketService;
import com.velopay.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/features")
@RequiredArgsConstructor
public class FeatureController {

    private final KYCService kycService;
    private final NotificationService notificationService;
    private final SupportTicketService supportTicketService;
    private final WalletService walletService;

    // --- KYC Endpoints ---
    @GetMapping("/kyc")
    public ResponseEntity<KYCData> getKYCStatus(Authentication authentication) {
        return ResponseEntity.ok(kycService.getKYCStatus(authentication.getName()));
    }

    @PostMapping("/kyc")
    public ResponseEntity<KYCData> submitKYC(Authentication authentication, @RequestBody Map<String, String> body) {
        String idFront = body.get("documentFrontUrl");
        String idBack = body.get("documentBackUrl");
        String selfie = body.get("selfieUrl");
        return ResponseEntity.ok(kycService.submitKYC(authentication.getName(), idFront, idBack, selfie));
    }

    // --- Notification Endpoints ---
    @GetMapping("/notifications")
    public ResponseEntity<List<Notification>> getNotifications(Authentication authentication) {
        return ResponseEntity.ok(notificationService.getNotifications(authentication.getName()));
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<?> markNotificationAsRead(Authentication authentication, @PathVariable String id) {
        notificationService.markAsRead(authentication.getName(), id);
        return ResponseEntity.ok().build();
    }

    // --- Support Tickets Endpoints ---
    @GetMapping("/tickets")
    public ResponseEntity<List<SupportTicket>> getTickets(Authentication authentication) {
        return ResponseEntity.ok(supportTicketService.getUserTickets(authentication.getName()));
    }

    @PostMapping("/tickets")
    public ResponseEntity<SupportTicket> createTicket(Authentication authentication,
            @RequestBody Map<String, String> body) {
        String subject = body.get("subject");
        String message = body.get("message");
        return ResponseEntity.ok(supportTicketService.createTicket(authentication.getName(), subject, message));
    }

    // --- Services & Shops Endpoint ---
    @PostMapping("/services/pay")
    public ResponseEntity<?> payService(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            Double amount = Double.valueOf(body.get("amount").toString());
            String serviceName = body.get("serviceName").toString(); // e.g., Water, Internet
            String accountReference = body.get("accountReference").toString();

            // Withdraw from wallet as "service_payment"
            walletService.withdraw(authentication.getName(), amount,
                    "Service: " + serviceName + " (Ref: " + accountReference + ")");

            return ResponseEntity.ok(Collections.singletonMap("message", "Service " + serviceName + " paid successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
