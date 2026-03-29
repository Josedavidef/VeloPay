package com.velopay.controller;

import com.velopay.model.SavingsGoal;
import com.velopay.service.SavingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/savings")
@RequiredArgsConstructor
public class SavingsController {

    private final SavingsService savingsService;

    @GetMapping
    public ResponseEntity<?> getGoals(Authentication authentication) {
        return ResponseEntity.ok(savingsService.getGoals(authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<?> createGoal(Authentication authentication,
                                        @RequestBody Map<String, Object> request) {
        try {
            SavingsGoal goal = savingsService.createGoal(authentication.getName(), request);
            return ResponseEntity.ok(goal);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/contribute")
    public ResponseEntity<?> contribute(Authentication authentication,
                                        @PathVariable String id,
                                        @RequestBody Map<String, Object> request) {
        try {
            Double amount = Double.valueOf(request.get("amount").toString());
            return ResponseEntity.ok(savingsService.contributeToGoal(authentication.getName(), id, amount));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/withdraw")
    public ResponseEntity<?> withdraw(Authentication authentication,
                                      @PathVariable String id,
                                      @RequestBody Map<String, Object> request) {
        try {
            Double amount = Double.valueOf(request.get("amount").toString());
            return ResponseEntity.ok(savingsService.withdrawFromGoal(authentication.getName(), id, amount));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGoal(Authentication authentication, @PathVariable String id) {
        try {
            savingsService.deleteGoal(authentication.getName(), id);
            return ResponseEntity.ok(Collections.singletonMap("message", "Goal deleted"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
