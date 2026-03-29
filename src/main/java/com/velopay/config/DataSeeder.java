package com.velopay.config;

import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        seedUser("Admin User", "admin@wallet.com", "admin", "Admin123!", "admin", 0.0);
        seedUser("Test User", "test@wallet.com", "testuser", "Test123!", "user", 1000000.0);
    }

    private void seedUser(String name, String email, String username, String password, String role, Double balance) {
        String encryptedEmail = CryptoUtils.encrypt(email);
        String encryptedUsername = CryptoUtils.encrypt(username);

        if (!userRepository.existsByEmail(encryptedEmail)) {
            User user = User.builder()
                    .name(CryptoUtils.encrypt(name))
                    .email(encryptedEmail)
                    .username(encryptedUsername)
                    .password(passwordEncoder.encode(password))
                    .documentType("DNI")
                    .documentNumber("00000000")
                    .country("US")
                    .authProvider("local")
                    .role(role)
                    .balance(balance)
                    .status("active")
                    .build();
            userRepository.save(user);
            System.out.println("Seeded user: " + email + " with role: " + role);
        }
    }
}
