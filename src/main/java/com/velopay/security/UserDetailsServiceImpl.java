package com.velopay.security;

import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String emailOrUsername) throws UsernameNotFoundException {
        String encryptedValue = com.velopay.util.CryptoUtils.encrypt(emailOrUsername.toLowerCase());

        User user = userRepository.findByEmail(encryptedValue)
                .orElseGet(() -> userRepository.findByUsername(encryptedValue)
                        .orElseThrow(() -> new UsernameNotFoundException(
                                "User not found with email or username: " + emailOrUsername)));

        if (!"active".equals(user.getStatus())) {
            throw new RuntimeException("Account is not active.");
        }

        return new org.springframework.security.core.userdetails.User(
                com.velopay.util.CryptoUtils.decrypt(user.getEmail()),
                user.getPassword() != null ? user.getPassword() : "",
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + user.getRole().toUpperCase())));
    }
}
