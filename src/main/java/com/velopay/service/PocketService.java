package com.velopay.service;

import com.velopay.model.Pocket;
import com.velopay.model.User;
import com.velopay.repository.PocketRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PocketService {

    private final PocketRepository pocketRepository;
    private final UserRepository userRepository;

    public Map<String, Object> createPocket(String email, Map<String, Object> request) {
        User user = getUserByEmail(email);
        
        String name = (String) request.get("name");
        Double initialAmount = Double.valueOf(request.get("initialAmount").toString());

        if (initialAmount < 0) {
            throw new RuntimeException("Initial amount cannot be negative");
        }
        if (user.getBalance() < initialAmount) {
            throw new RuntimeException("Insufficient balance");
        }

        user.setBalance(user.getBalance() - initialAmount);
        userRepository.save(user);

        Pocket pocket = Pocket.builder()
                .userId(user.getId())
                .name(name)
                .balance(initialAmount)
                .build();
        pocket = pocketRepository.save(pocket);

        Map<String, Object> response = new HashMap<>();
        response.put("newBalance", user.getBalance());
        response.put("pocket", pocket);
        return response;
    }

    private void validateActiveUser(User user) {
        if (!"active".equals(user.getStatus()) && !"admin".equals(user.getRole())) {
            throw new RuntimeException("La cuenta está desactivada por un administrador.");
        }
    }

    public Map<String, Object> handleTransaction(String email, String pocketId, Map<String, Object> request) {
        User user = getUserByEmail(email);
        validateActiveUser(user);
        Pocket pocket = pocketRepository.findById(pocketId)
                .orElseThrow(() -> new RuntimeException("Pocket not found"));

        if (!pocket.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        String type = (String) request.get("type");
        Double amount = Double.valueOf(request.get("amount").toString());

        if (amount <= 0) throw new RuntimeException("Invalid amount");

        if ("add".equals(type)) {
            if (user.getBalance() < amount) throw new RuntimeException("Insufficient balance");
            user.setBalance(user.getBalance() - amount);
            pocket.setBalance(pocket.getBalance() + amount);
        } else if ("withdraw".equals(type)) {
            if (pocket.getBalance() < amount) throw new RuntimeException("Insufficient pocket balance");
            pocket.setBalance(pocket.getBalance() - amount);
            user.setBalance(user.getBalance() + amount);
        } else {
            throw new RuntimeException("Invalid transaction type");
        }

        userRepository.save(user);
        pocketRepository.save(pocket);

        Map<String, Object> response = new HashMap<>();
        response.put("newMainBalance", user.getBalance());
        response.put("pocketBalance", pocket.getBalance());
        return response;
    }

    public Map<String, Object> deletePocket(String email, String pocketId) {
        User user = getUserByEmail(email);
        validateActiveUser(user);
        Pocket pocket = pocketRepository.findById(pocketId)
                .orElseThrow(() -> new RuntimeException("Pocket not found"));

        if (!pocket.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        user.setBalance(user.getBalance() + pocket.getBalance());
        userRepository.save(user);
        pocketRepository.delete(pocket);

        Map<String, Object> response = new HashMap<>();
        response.put("newMainBalance", user.getBalance());
        response.put("message", "Pocket deleted");
        return response;
    }

    public List<Pocket> getPockets(String email) {
        User user = getUserByEmail(email);
        return pocketRepository.findByUserId(user.getId());
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
