package com.velopay.controller;

import com.velopay.service.PayPalService;
import com.velopay.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/paypal")
@RequiredArgsConstructor
public class PayPalController {

    private final PayPalService payPalService;
    private final WalletService walletService;

    /**
     * Create a PayPal order for the given amount.
     * Frontend calls this, gets back a PayPal order ID for the SDK popup.
     */
    @PostMapping(value = "/create-order", produces = "application/json")
    public ResponseEntity<String> createOrder(Authentication authentication,
                                          @RequestBody Map<String, Object> body) {
        try {
            double amount = Double.parseDouble(body.get("amount").toString());
            if (amount < 1.00) {
                return ResponseEntity.badRequest()
                        .body("{\"error\":\"El monto minimo es $1.00 USD\"}");
            }
            if (amount > 10000.00) {
                return ResponseEntity.badRequest()
                        .body("{\"error\":\"El monto maximo es $10,000.00 USD\"}");
            }

            String response = payPalService.createOrder(amount);
            // Return the raw PayPal JSON response directly (contains "id" for the order)
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error creating PayPal order", e);
            return ResponseEntity.status(500)
                    .body("{\"error\":\"Error al crear orden de PayPal: " + e.getMessage().replace("\"", "'") + "\"}");
        }
    }

    /**
     * Capture a PayPal order after the user approves payment.
     * On success, deposits the captured amount into the user's wallet.
     */
    @PostMapping("/capture-order")
    public ResponseEntity<?> captureOrder(Authentication authentication,
                                           @RequestBody Map<String, Object> body) {
        try {
            String orderId = body.get("orderId").toString();
            String captureResponse = payPalService.captureOrder(orderId);

            if (!payPalService.isCaptureCompleted(captureResponse)) {
                return ResponseEntity.badRequest()
                        .body(Collections.singletonMap("error", "El pago no fue completado en PayPal"));
            }

            double capturedAmount = payPalService.extractCapturedAmount(captureResponse);
            if (capturedAmount <= 0) {
                return ResponseEntity.badRequest()
                        .body(Collections.singletonMap("error", "No se pudo determinar el monto capturado"));
            }

            // Deposit the amount into the user's wallet
            String email = authentication.getName();
            walletService.deposit(email, capturedAmount, "paypal");

            log.info("PayPal deposit of ${} completed for user {}", capturedAmount, email);

            return ResponseEntity.ok(Collections.singletonMap("message",
                    "Deposito de $" + String.format("%.2f", capturedAmount) + " exitoso via PayPal"));
        } catch (Exception e) {
            log.error("Error capturing PayPal order", e);
            return ResponseEntity.internalServerError()
                    .body(Collections.singletonMap("error", "Error al procesar pago de PayPal: " + e.getMessage()));
        }
    }
}
