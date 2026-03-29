package com.velopay.controller;

import com.velopay.dto.TransferRequest;
import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.service.WalletService;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final UserRepository userRepository;
    private final WalletService walletService;

    /**
     * Public endpoint: look up a user by username for the pay page.
     * Returns only safe public fields (name, photo).
     */
    @GetMapping("/user/{username}")
    public ResponseEntity<?> getPublicUser(@PathVariable String username) {
        try {
            String encryptedUsername = CryptoUtils.encrypt(username.toLowerCase());
            User user = userRepository.findByUsername(encryptedUsername)
                    .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

            Map<String, Object> publicInfo = new HashMap<>();
            publicInfo.put("name", CryptoUtils.decrypt(user.getName()));
            publicInfo.put("photo", user.getProfilePhoto());
            publicInfo.put("username", CryptoUtils.decrypt(user.getUsername()));

            return ResponseEntity.ok(publicInfo);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Authenticated endpoint: pay another user via their username handle.
     * Requires JWT in Authorization header.
     */
    @PostMapping("/pay")
    public ResponseEntity<?> payUser(Authentication authentication, @RequestBody Map<String, Object> body) {
        try {
            if (authentication == null) {
                return ResponseEntity.status(401).body(Collections.singletonMap("error", "Debes iniciar sesión para enviar pagos"));
            }

            String toUserHandle = body.get("toUserHandle").toString();
            Double amount = Double.valueOf(body.get("amount").toString());
            String message = body.containsKey("message") && body.get("message") != null
                    ? body.get("message").toString()
                    : "Pago via link";

            // Use WalletService.transfer with a TransferRequest
            TransferRequest request = new TransferRequest();
            request.setRecipientUsername(toUserHandle);
            request.setAmount(amount);
            request.setDescription(message);

            walletService.transfer(authentication.getName(), request);

            // Return the sender's new balance
            String encryptedEmail = CryptoUtils.encrypt(authentication.getName());
            User sender = userRepository.findByEmail(encryptedEmail)
                    .orElseThrow(() -> new RuntimeException("Sender not found"));

            Map<String, Object> result = new HashMap<>();
            result.put("message", "Pago enviado exitosamente");
            result.put("newBalance", sender.getBalance());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
