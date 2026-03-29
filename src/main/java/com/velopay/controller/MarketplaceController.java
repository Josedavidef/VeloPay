package com.velopay.controller;

import com.velopay.model.BusinessRequest;
import com.velopay.model.EscrowOrder;
import com.velopay.model.Product;
import com.velopay.service.MarketplaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;
import java.util.Base64;

@RestController
@RequestMapping("/api/marketplace")
@RequiredArgsConstructor
public class MarketplaceController {

    private final MarketplaceService marketplaceService;

    // ======================== Business Requests ========================

    @PostMapping("/business-request")
    public ResponseEntity<?> submitBusinessRequest(Authentication authentication,
                                                    @RequestBody Map<String, Object> request) {
        try {
            BusinessRequest br = marketplaceService.submitBusinessRequest(authentication.getName(), request);
            return ResponseEntity.ok(br);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping("/my-requests")
    public ResponseEntity<?> getMyRequests(Authentication authentication) {
        return ResponseEntity.ok(marketplaceService.getMyBusinessRequests(authentication.getName()));
    }

    // ======================== Products ========================

    @PostMapping("/products")
    public ResponseEntity<?> createProduct(Authentication authentication,
                                            @RequestBody Map<String, Object> request) {
        try {
            Product product = marketplaceService.createProduct(authentication.getName(), request);
            return ResponseEntity.ok(product);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping("/products")
    public ResponseEntity<?> getAllProducts() {
        return ResponseEntity.ok(marketplaceService.getAllActiveProducts());
    }

    @GetMapping("/my-products")
    public ResponseEntity<?> getMyProducts(Authentication authentication) {
        return ResponseEntity.ok(marketplaceService.getMyProducts(authentication.getName()));
    }

    @GetMapping("/product-image/{id}")
    public ResponseEntity<byte[]> getProductImage(@PathVariable String id) {
        try {
            Product product = marketplaceService.getProductById(id);
            String imageData = product.getImageData();
            if (imageData == null || imageData.isEmpty()) {
                return ResponseEntity.notFound().build();
            }
            // imageData format: "data:image/png;base64,iVBOR..."
            String base64 = imageData;
            String contentType = "image/png";
            if (imageData.contains(",")) {
                String header = imageData.substring(0, imageData.indexOf(","));
                base64 = imageData.substring(imageData.indexOf(",") + 1);
                if (header.contains("image/jpeg")) contentType = "image/jpeg";
                else if (header.contains("image/gif")) contentType = "image/gif";
                else if (header.contains("image/webp")) contentType = "image/webp";
            }
            byte[] bytes = Base64.getDecoder().decode(base64);
            return ResponseEntity.ok()
                    .header("Content-Type", contentType)
                    .header("Cache-Control", "public, max-age=86400")
                    .body(bytes);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PatchMapping("/products/{id}")
    public ResponseEntity<?> updateProduct(Authentication authentication,
                                            @PathVariable String id,
                                            @RequestBody Map<String, Object> request) {
        try {
            Product product = marketplaceService.updateProduct(authentication.getName(), id, request);
            return ResponseEntity.ok(product);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<?> deleteProduct(Authentication authentication, @PathVariable String id) {
        try {
            marketplaceService.deleteProduct(authentication.getName(), id);
            return ResponseEntity.ok(Collections.singletonMap("message", "Product deleted successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    // ======================== Escrow Orders ========================

    @PostMapping("/purchase/{productId}")
    public ResponseEntity<?> purchase(Authentication authentication, @PathVariable String productId,
                                        @RequestBody(required = false) Map<String, Object> body) {
        try {
            int quantity = 1;
            if (body != null && body.containsKey("quantity")) {
                quantity = Integer.parseInt(body.get("quantity").toString());
            }
            EscrowOrder order = marketplaceService.purchaseProduct(authentication.getName(), productId, quantity);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/orders/{orderId}/claim")
    public ResponseEntity<?> claimEscrow(Authentication authentication, @PathVariable String orderId,
                                        @RequestBody Map<String, Object> body) {
        try {
            if (body == null || !body.containsKey("pin")) {
                throw new RuntimeException("PIN es requerido");
            }
            String pin = body.get("pin").toString();
            EscrowOrder order = marketplaceService.claimEscrow(authentication.getName(), orderId, pin);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            res.put("amount", order.getAmount());
            res.put("commission", order.getCommission());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/orders/{orderId}/refund")
    public ResponseEntity<?> requestRefund(Authentication authentication, @PathVariable String orderId) {
        try {
            EscrowOrder order = marketplaceService.requestRefund(authentication.getName(), orderId);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/orders/{orderId}/confirm-refund")
    public ResponseEntity<?> confirmRefund(Authentication authentication, @PathVariable String orderId) {
        try {
            EscrowOrder order = marketplaceService.confirmRefund(authentication.getName(), orderId);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/orders/{orderId}/cancel")
    public ResponseEntity<?> cancelOrder(Authentication authentication, @PathVariable String orderId) {
        try {
            EscrowOrder order = marketplaceService.cancelOrder(authentication.getName(), orderId);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/orders/{orderId}/reject")
    public ResponseEntity<?> rejectOrder(Authentication authentication, @PathVariable String orderId,
                                         @RequestBody Map<String, Object> body) {
        try {
            if (body == null || !body.containsKey("reason")) {
                throw new RuntimeException("Debe proporcionar un motivo de rechazo");
            }
            String reason = body.get("reason").toString();
            EscrowOrder order = marketplaceService.rejectOrder(authentication.getName(), orderId, reason);
            java.util.Map<String, Object> res = new java.util.HashMap<>();
            res.put("id", order.getId());
            res.put("status", order.getStatus());
            return ResponseEntity.ok(res);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @GetMapping("/my-orders")
    public ResponseEntity<?> getMyOrders(Authentication authentication) {
        return ResponseEntity.ok(marketplaceService.getMyOrders(authentication.getName()));
    }

    @GetMapping("/my-purchases")
    public ResponseEntity<?> getMyPurchases(Authentication authentication) {
        return ResponseEntity.ok(marketplaceService.getMyPurchases(authentication.getName()));
    }

    @GetMapping("/seller-orders")
    public ResponseEntity<?> getSellerOrders(Authentication authentication) {
        return ResponseEntity.ok(marketplaceService.getSellerOrders(authentication.getName()));
    }
}
