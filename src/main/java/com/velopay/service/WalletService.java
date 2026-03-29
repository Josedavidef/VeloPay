package com.velopay.service;

import com.velopay.dto.TransferRequest;
import com.velopay.model.Transaction;
import com.velopay.model.User;
import com.velopay.repository.TransactionRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WalletService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public void transfer(String senderEmail, TransferRequest request) {
        User sender = getUserByEmail(senderEmail);
        validateActiveUser(sender);

        String encryptedRecipientUsername = CryptoUtils.encrypt(request.getRecipientUsername().toLowerCase());

        User recipient = userRepository.findByUsername(encryptedRecipientUsername)
                .orElseThrow(() -> new RuntimeException("Recipient not found"));

        if (sender.getId().equals(recipient.getId())) {
            throw new RuntimeException("Cannot transfer to yourself");
        }

        Double senderBalance = sender.getBalance() != null ? sender.getBalance() : 0.0;
        
        // Fee applies only if sending to an approved business
        double fee = 0.0;
        if (recipient.getSellerApproved() != null && recipient.getSellerApproved()) {
            fee = request.getAmount() * 0.02;
        }
        double totalDeduction = request.getAmount() + fee;

        if (senderBalance < totalDeduction) {
            throw new RuntimeException("Insufficient funds" + (fee > 0 ? " including 2% fee" : ""));
        }

        // Update balances
        sender.setBalance(senderBalance - totalDeduction);
        Double recipientBalance = recipient.getBalance() != null ? recipient.getBalance() : 0.0;
        recipient.setBalance(recipientBalance + request.getAmount());

        userRepository.save(sender);
        userRepository.save(recipient);

        // Generating short independent references to fit within DB VARCHAR limits
        String baseTime = Long.toString(System.currentTimeMillis(), 36).toUpperCase();
        
        // Sender Transaction
        Transaction senderTx = Transaction.builder()
                .userId(sender.getId())
                .type("transfer_out")
                .amount(-request.getAmount())
                .description(request.getDescription() != null ? request.getDescription() : "Transferencia saliente")
                .relatedUserId(recipient != null ? recipient.getId() : null)
                .relatedUserName(recipient.getName() != null ? CryptoUtils.decrypt(recipient.getName()) : "Usuario")
                .relatedUserUsername(recipient.getUsername() != null ? CryptoUtils.decrypt(recipient.getUsername()) : "usuario")
                .transactionReference("O-" + baseTime + "-" + UUID.randomUUID().toString().substring(0, 4))
                .movementType("expense")
                .build();

        // Recipient Transaction
        Transaction recipientTx = Transaction.builder()
                .userId(recipient.getId())
                .type("transfer_in")
                .amount(request.getAmount())
                .description(request.getDescription() != null ? request.getDescription() : "Transferencia entrante")
                .relatedUserId(sender != null ? sender.getId() : null)
                .relatedUserName(sender.getName() != null ? CryptoUtils.decrypt(sender.getName()) : "Usuario")
                .relatedUserUsername(sender.getUsername() != null ? CryptoUtils.decrypt(sender.getUsername()) : "usuario")
                .transactionReference("I-" + baseTime + "-" + UUID.randomUUID().toString().substring(0, 4))
                .movementType("income")
                .build();

        // Fee Transaction only if applicable
        if (fee > 0) {
            Transaction feeTx = Transaction.builder()
                    .userId(sender.getId())
                    .type("fee")
                    .amount(-fee)
                    .description("Comisión por transferencia comercial (2%)")
                    .relatedUserId(null)
                    .transactionReference("F-" + baseTime + "-" + UUID.randomUUID().toString().substring(0, 4))
                    .movementType("expense")
                    .build();
            transactionRepository.save(feeTx);
        }

        transactionRepository.save(senderTx);
        transactionRepository.save(recipientTx);
    }

    public void deposit(String email, Double amount, String method) {
        User user = getUserByEmail(email);
        validateActiveUser(user);

        user.setBalance(user.getBalance() + amount);
        userRepository.save(user);

        Transaction tx = Transaction.builder()
                .userId(user.getId())
                .type("deposit")
                .amount(amount)
                .description("Deposit via " + method)
                .transactionReference("DEP-" + System.currentTimeMillis())
                .paymentMethod(method)
                .movementType("income")
                .build();

        transactionRepository.save(tx);
    }

    public void withdraw(String email, Double amount, String targetAccount) {
        User user = getUserByEmail(email);
        validateActiveUser(user);

        if (user.getBalance() < amount) {
            throw new RuntimeException("Insufficient funds for withdrawal");
        }

        user.setBalance(user.getBalance() - amount);
        userRepository.save(user);

        Transaction tx = Transaction.builder()
                .userId(user.getId())
                .type("withdrawal")
                .amount(-amount)
                .description("Withdrawal to account " + targetAccount)
                .transactionReference("WD-" + System.currentTimeMillis())
                .paymentMethod("bank_transfer")
                .movementType("expense")
                .build();

        transactionRepository.save(tx);
    }

    public List<Transaction> getTransactions(String email) {
        User user = getUserByEmail(email);
        return transactionRepository.findByUserIdOrderByDateDesc(user.getId());
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private void validateActiveUser(User user) {
        if (!"active".equals(user.getStatus()) && !"admin".equals(user.getRole())) {
            throw new RuntimeException("La cuenta está desactivada por un administrador.");
        }
    }
}
