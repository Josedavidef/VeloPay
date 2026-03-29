package com.velopay.controller;

import com.velopay.service.PocketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/pockets")
@RequiredArgsConstructor
public class PocketController {

    private final PocketService pocketService;

    @PostMapping
    public ResponseEntity<?> createPocket(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(pocketService.createPocket(authentication.getName(), body));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getPockets(Authentication authentication) {
        return ResponseEntity.ok(pocketService.getPockets(authentication.getName()));
    }

    @PostMapping("/{id}/transaction")
    public ResponseEntity<?> getPocketTransactions(Authentication authentication, @PathVariable String id, @RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(pocketService.handleTransaction(authentication.getName(), id, body));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePocket(Authentication authentication, @PathVariable String id) {
        try {
            return ResponseEntity.ok(pocketService.deletePocket(authentication.getName(), id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
