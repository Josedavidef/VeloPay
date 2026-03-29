package com.velopay.controller;

import com.velopay.model.SavingsGoal;
import com.velopay.model.Transaction;
import com.velopay.model.User;
import com.velopay.repository.TransactionRepository;
import com.velopay.repository.UserRepository;
import com.velopay.service.MarketplaceService;
import com.velopay.service.SavingsService;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final MarketplaceService marketplaceService;
    private final SavingsService savingsService;
    private final com.velopay.service.NotificationService notificationService;

    private boolean isAdmin(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) return false;
        User user = userRepository.findByEmail(CryptoUtils.encrypt(authentication.getName())).orElse(null);
        return user != null && "admin".equalsIgnoreCase(user.getRole());
    }

    private User getAdminUser(Authentication authentication) {
        return userRepository.findByEmail(CryptoUtils.encrypt(authentication.getName())).orElse(null);
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<User> users = userRepository.findAll();
        List<Transaction> txs = transactionRepository.findAll();

        long totalUsers = users.size();
        long blockedUsers = users.stream().filter(u -> "inactive".equals(u.getStatus()) || "deleted".equals(u.getStatus())).count();
        double totalMoney = users.stream().mapToDouble(u -> u.getBalance() != null ? u.getBalance() : 0.0).sum();
        long totalTransactions = txs.size();

        // Admin commission balance
        User admin = getAdminUser(authentication);
        double commissionBalance = admin != null && admin.getCommissionBalance() != null ? admin.getCommissionBalance() : 0.0;

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("blockedUsers", blockedUsers);
        stats.put("totalMoney", totalMoney);
        stats.put("totalTransactions", totalTransactions);
        stats.put("commissionBalance", commissionBalance);

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/users")
    public ResponseEntity<?> getUsers(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<Map<String, Object>> userList = userRepository.findAll().stream().map(u -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("name", u.getName() != null ? CryptoUtils.decrypt(u.getName()) : "Desconocido");
            map.put("email", u.getEmail() != null ? CryptoUtils.decrypt(u.getEmail()) : "Desconocido");
            map.put("username", u.getUsername() != null ? CryptoUtils.decrypt(u.getUsername()) : "desconocido");
            map.put("auth_provider", u.getAuthProvider());
            map.put("balance", u.getBalance() != null ? u.getBalance() : 0.0);
            map.put("status", u.getStatus() != null ? u.getStatus() : "active");
            map.put("role", u.getRole() != null ? u.getRole() : "user");
            map.put("kycStatus", u.getKycStatus() != null ? u.getKycStatus() : "none");
            map.put("sellerApproved", u.getSellerApproved() != null ? u.getSellerApproved() : false);
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(userList);
    }

    @PostMapping("/users/{id}/deactivate")
    public ResponseEntity<?> deactivateUser(@PathVariable String id, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        User user = userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setStatus("inactive");
        userRepository.save(user);
        return ResponseEntity.ok(Collections.singletonMap("message", "User deactivated"));
    }

    @PostMapping("/users/{id}/reactivate")
    public ResponseEntity<?> reactivateUser(@PathVariable String id, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        User user = userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setStatus("active");
        user.setDeletedAt(null);
        userRepository.save(user);
        return ResponseEntity.ok(Collections.singletonMap("message", "User reactivated"));
    }

    @PostMapping("/users/{id}/delete")
    public ResponseEntity<?> deleteUser(@PathVariable String id, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        User user = userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setStatus("deleted");
        user.setDeletedAt(LocalDateTime.now().toString());
        userRepository.save(user);
        return ResponseEntity.ok(Collections.singletonMap("message", "User deleted"));
    }

    @GetMapping("/transactions")
    public ResponseEntity<?> getTransactions(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<Map<String, Object>> txList = transactionRepository.findAll().stream().map(tx -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", tx.getId());
            User txUser = userRepository.findById(tx.getUserId()).orElse(null);
            String senderName = "Sistema";
            if (txUser != null && txUser.getName() != null) {
                senderName = CryptoUtils.decrypt(txUser.getName());
            }
            map.put("sender_name", senderName);
            map.put("receiver_name", tx.getRelatedUserName() != null ? tx.getRelatedUserName() : "N/A");
            map.put("amount", Math.abs(tx.getAmount() != null ? tx.getAmount() : 0.0));
            map.put("type", tx.getType());
            map.put("date", tx.getDate());
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(txList);
    }

    @PostMapping("/transactions/{id}/reverse")
    public ResponseEntity<?> reverseTransaction(@PathVariable String id, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        return ResponseEntity.ok(Collections.singletonMap("message", "Reversal simulated successfully (feature in development)"));
    }

    // ======================== Marketplace Admin ========================

    @GetMapping("/business-requests")
    public ResponseEntity<?> getPendingBusinessRequests(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<Map<String, Object>> result = marketplaceService.getPendingRequests().stream().map(br -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", br.getId());
            map.put("businessName", br.getBusinessName());
            map.put("businessDescription", br.getBusinessDescription());
            map.put("status", br.getStatus());
            map.put("requestedAt", br.getRequestedAt());
            // Include user info
            User brUser = userRepository.findById(br.getUserId()).orElse(null);
            if (brUser != null) {
                map.put("userName", brUser.getName() != null ? CryptoUtils.decrypt(brUser.getName()) : "Desconocido");
                map.put("userEmail", brUser.getEmail() != null ? CryptoUtils.decrypt(brUser.getEmail()) : "");
                map.put("userId", brUser.getId());
            }
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }

    @PostMapping("/business-requests/{id}/approve")
    public ResponseEntity<?> approveBusinessRequest(@PathVariable String id, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        try {
            return ResponseEntity.ok(marketplaceService.approveBusinessRequest(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @PostMapping("/business-requests/{id}/reject")
    public ResponseEntity<?> rejectBusinessRequest(@PathVariable String id, Authentication authentication,
                                                    @RequestBody(required = false) Map<String, Object> body) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));
        String notes = body != null && body.containsKey("notes") ? (String) body.get("notes") : "";
        try {
            return ResponseEntity.ok(marketplaceService.rejectBusinessRequest(id, notes));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    // ======================== Savings Metrics ========================

    @GetMapping("/savings-metrics")
    public ResponseEntity<?> getSavingsMetrics(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<SavingsGoal> allGoals = savingsService.getAllGoals();
        long totalGoals = allGoals.size();
        long completedGoals = allGoals.stream().filter(g -> "completed".equals(g.getStatus())).count();
        long activeGoals = allGoals.stream().filter(g -> "active".equals(g.getStatus())).count();
        double totalSaved = allGoals.stream().mapToDouble(g -> g.getCurrentAmount() != null ? g.getCurrentAmount() : 0.0).sum();
        double totalTargeted = allGoals.stream().mapToDouble(g -> g.getTargetAmount() != null ? g.getTargetAmount() : 0.0).sum();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalGoals", totalGoals);
        metrics.put("completedGoals", completedGoals);
        metrics.put("activeGoals", activeGoals);
        metrics.put("totalSaved", totalSaved);
        metrics.put("totalTargeted", totalTargeted);
        metrics.put("completionRate", totalGoals > 0 ? (completedGoals * 100.0 / totalGoals) : 0);

        return ResponseEntity.ok(metrics);
    }

    @GetMapping("/savings-goals")
    public ResponseEntity<?> getAllSavingsGoals(Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        List<Map<String, Object>> result = savingsService.getAllGoals().stream().map(g -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", g.getId());
            map.put("name", g.getName());
            map.put("targetAmount", g.getTargetAmount());
            map.put("currentAmount", g.getCurrentAmount());
            map.put("deadline", g.getDeadline());
            map.put("status", g.getStatus());
            map.put("createdAt", g.getCreatedAt());
            User sgUser = userRepository.findById(g.getUserId()).orElse(null);
            if (sgUser != null) {
                map.put("userId", sgUser.getId());
                map.put("userName", sgUser.getName() != null ? CryptoUtils.decrypt(sgUser.getName()) : "Desconocido");
                map.put("userEmail", sgUser.getEmail() != null ? CryptoUtils.decrypt(sgUser.getEmail()) : "");
            }
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }

    @PostMapping("/savings-goals/{id}/message")
    public ResponseEntity<?> sendSavingsMessage(@PathVariable String id, @RequestBody Map<String, String> body, Authentication authentication) {
        if (!isAdmin(authentication)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Collections.singletonMap("error", "Access Denied"));

        String message = body.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "El mensaje no puede estar vacío"));
        }

        SavingsGoal goal = savingsService.getAllGoals().stream()
                .filter(g -> g.getId().equals(id))
                .findFirst()
                .orElse(null);

        if (goal == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Meta de ahorro no encontrada"));
        }

        User user = userRepository.findById(goal.getUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Usuario no encontrado para esta meta"));
        }

        notificationService.createNotification(
                user.getId(),
                "Mensaje del Administrador (Meta: " + goal.getName() + ")",
                message,
                "alert"
        );

        return ResponseEntity.ok(Collections.singletonMap("message", "Mensaje enviado exitosamente"));
    }
}
