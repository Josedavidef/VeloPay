package com.velopay.controller;

import com.velopay.dto.TransferRequest;
import com.velopay.model.Transaction;
import com.velopay.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;

    @PostMapping("/transfer")
    public ResponseEntity<?> transfer(Authentication authentication, @RequestBody TransferRequest request) {
        try {
            walletService.transfer(authentication.getName(), request);
            return ResponseEntity.ok().body(Collections.singletonMap("message", "Transfer successful"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/deposit")
    public ResponseEntity<?> deposit(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            Double amount = Double.valueOf(body.get("amount").toString());
            String method = body.getOrDefault("method", "card").toString();
            walletService.deposit(authentication.getName(), amount, method);
            return ResponseEntity.ok().body(Collections.singletonMap("message", "Deposit successful"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/withdraw")
    public ResponseEntity<?> withdraw(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            Double amount = Double.valueOf(body.get("amount").toString());
            String targetAccount = body.get("targetAccount").toString();
            walletService.withdraw(authentication.getName(), amount, targetAccount);
            return ResponseEntity.ok().body(Collections.singletonMap("message", "Withdrawal successful"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Transaction>> getTransactions(Authentication authentication) {
        List<Transaction> transactions = walletService.getTransactions(authentication.getName());
        return ResponseEntity.ok(transactions);
    }
}
