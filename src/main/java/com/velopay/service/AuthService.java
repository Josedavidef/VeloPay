package com.velopay.service;

import com.velopay.dto.AuthResponse;
import com.velopay.dto.LoginRequest;
import com.velopay.dto.RegisterRequest;
import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.security.JwtTokenProvider;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuthenticationManager authenticationManager;

    public AuthResponse login(LoginRequest request) {
        String encryptedEmail = CryptoUtils.encrypt(request.getEmail());

        Optional<User> userOpt = userRepository.findByEmail(encryptedEmail);
        if (!userOpt.isPresent()) {
            throw new RuntimeException("Invalid credentials");
        }

        User user = userOpt.get();

        if ("google".equals(user.getAuthProvider())) {
            throw new RuntimeException("This account uses Google sign-in. Please use the Google button.");
        }

        if (!"active".equals(user.getStatus())) {
            throw new RuntimeException("Account is inactive or deleted.");
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        return AuthResponse.builder()
                .token(jwt)
                .message("Login successful")
                .user(buildDecryptedUserDto(user))
                .build();
    }

    public AuthResponse register(RegisterRequest request) {
        String encryptedEmail = CryptoUtils.encrypt(request.getEmail());
        String encryptedUsername = CryptoUtils.encrypt(request.getUsername().toLowerCase());

        if (userRepository.existsByEmail(encryptedEmail)) {
            throw new RuntimeException("Email already exists");
        }
        if (userRepository.existsByUsername(encryptedUsername)) {
            throw new RuntimeException("Username already exists");
        }

        User user = User.builder()
                .name(CryptoUtils.encrypt(request.getName()))
                .email(encryptedEmail)
                .username(encryptedUsername)
                .password(passwordEncoder.encode(request.getPassword()))
                .documentType(request.getDocumentType())
                .documentNumber(request.getDocumentNumber()) // Could encrypt if needed
                .country(request.getCountry())
                .authProvider("local")
                .role("user")
                .balance(0.0)
                .status("active")
                .build();

        user = userRepository.save(user);

        // Generate token immediately after register if needed, or require login
        String token = tokenProvider.generateTokenFromEmail(request.getEmail());

        return AuthResponse.builder()
                .token(token)
                .message("Registration successful")
                .user(buildDecryptedUserDto(user))
                .build();
    }

    private AuthResponse.UserDto buildDecryptedUserDto(User user) {
        AuthResponse.UserDto dto = AuthResponse.UserDto.fromEntity(user);
        dto.setName(CryptoUtils.decrypt(user.getName()));
        dto.setEmail(CryptoUtils.decrypt(user.getEmail()));
        dto.setUsername(CryptoUtils.decrypt(user.getUsername()));
        return dto;
    }
}
