package com.velopay.controller;

import com.velopay.model.PaymentRequest;
import com.velopay.service.PaymentRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payment-requests")
@RequiredArgsConstructor
public class PaymentRequestController {

    private final PaymentRequestService paymentRequestService;

    @GetMapping("/pending")
    public ResponseEntity<List<PaymentRequest>> getPendingRequests(Authentication authentication) {
        return ResponseEntity.ok(paymentRequestService.getPendingRequests(authentication.getName()));
    }

    @PostMapping("/create")
    public ResponseEntity<?> createRequest(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            String targetUsername = body.get("username").toString();
            Double amount = Double.valueOf(body.get("amount").toString());
            String description = body.getOrDefault("description", "").toString();

            PaymentRequest request = paymentRequestService.createRequest(authentication.getName(), targetUsername,
                    amount, description);
            return ResponseEntity.ok(request);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/respond")
    public ResponseEntity<?> respond(Authentication authentication, @PathVariable("id") String id,
            @RequestBody Map<String, Boolean> body) {
        try {
            boolean approve = Boolean.TRUE.equals(body.get("approve"));
            paymentRequestService.respondToRequest(authentication.getName(), id, approve);
            return ResponseEntity.ok(Collections.singletonMap("message", "Responded successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
