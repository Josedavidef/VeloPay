package com.velopay.service;

import com.velopay.model.SavingsGoal;
import com.velopay.model.User;
import com.velopay.repository.SavingsGoalRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SavingsService {

    private final SavingsGoalRepository savingsGoalRepository;
    private final UserRepository userRepository;

    public List<SavingsGoal> getGoals(String email) {
        User user = getUserByEmail(email);
        return savingsGoalRepository.findByUserId(user.getId());
    }

    public SavingsGoal createGoal(String email, Map<String, Object> request) {
        User user = getUserByEmail(email);

        String name = (String) request.get("name");
        Double targetAmount = Double.valueOf(request.get("targetAmount").toString());
        String deadlineStr = (String) request.get("deadline");

        LocalDateTime deadline = null;
        if (deadlineStr != null && !deadlineStr.isEmpty()) {
            deadline = LocalDateTime.parse(deadlineStr + "T23:59:59");
        }

        SavingsGoal goal = SavingsGoal.builder()
                .userId(user.getId())
                .name(name)
                .targetAmount(targetAmount)
                .currentAmount(0.0)
                .deadline(deadline != null ? deadline.toString() : null)
                .status("active")
                .build();

        return savingsGoalRepository.save(goal);
    }

    public Map<String, Object> contributeToGoal(String email, String goalId, Double amount) {
        User user = getUserByEmail(email);
        SavingsGoal goal = savingsGoalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Goal not found"));

        if (!goal.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        if (user.getBalance() < amount) {
            throw new RuntimeException("Insufficient balance");
        }

        user.setBalance(user.getBalance() - amount);
        goal.setCurrentAmount(goal.getCurrentAmount() + amount);

        if (goal.getCurrentAmount() >= goal.getTargetAmount()) {
            goal.setStatus("completed");
        }

        userRepository.save(user);
        savingsGoalRepository.save(goal);

        Map<String, Object> result = new HashMap<>();
        result.put("newBalance", user.getBalance());
        result.put("goalAmount", goal.getCurrentAmount());
        result.put("goalStatus", goal.getStatus());
        return result;
    }

    public Map<String, Object> withdrawFromGoal(String email, String goalId, Double amount) {
        User user = getUserByEmail(email);
        SavingsGoal goal = savingsGoalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Goal not found"));

        if (!goal.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        if (goal.getCurrentAmount() < amount) {
            throw new RuntimeException("Insufficient savings in this goal");
        }

        goal.setCurrentAmount(goal.getCurrentAmount() - amount);
        user.setBalance(user.getBalance() + amount);

        if ("completed".equals(goal.getStatus()) && goal.getCurrentAmount() < goal.getTargetAmount()) {
            goal.setStatus("active");
        }

        userRepository.save(user);
        savingsGoalRepository.save(goal);

        Map<String, Object> result = new HashMap<>();
        result.put("newBalance", user.getBalance());
        result.put("goalAmount", goal.getCurrentAmount());
        result.put("goalStatus", goal.getStatus());
        return result;
    }

    public void deleteGoal(String email, String goalId) {
        User user = getUserByEmail(email);
        SavingsGoal goal = savingsGoalRepository.findById(goalId)
                .orElseThrow(() -> new RuntimeException("Goal not found"));

        if (!goal.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        // Return any saved money to user balance
        if (goal.getCurrentAmount() > 0) {
            user.setBalance(user.getBalance() + goal.getCurrentAmount());
            userRepository.save(user);
        }

        savingsGoalRepository.delete(goal);
    }

    // Admin method: get all savings goals for all users
    public List<SavingsGoal> getAllGoals() {
        return savingsGoalRepository.findAll();
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
