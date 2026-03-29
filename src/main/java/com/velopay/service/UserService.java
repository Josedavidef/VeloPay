package com.velopay.service;

import com.velopay.dto.AuthResponse;
import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public AuthResponse.UserDto getProfile(String email) {
        User user = getUserByEmail(email);
        return buildDecryptedUserDto(user);
    }

    public AuthResponse.UserDto searchUser(String username) {
        String encryptedUser = com.velopay.util.CryptoUtils.encrypt(username.toLowerCase());
        User user = userRepository.findByUsername(encryptedUser)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return buildDecryptedUserDto(user);
    }

    public AuthResponse.UserDto updateProfile(String email, java.util.Map<String, String> data) {
        User user = getUserByEmail(email);
        if (data.containsKey("documentNumber")) user.setDocumentNumber(data.get("documentNumber"));
        if (data.containsKey("country")) user.setCountry(data.get("country"));
        if (data.containsKey("theme")) user.setTheme(data.get("theme"));
        user = userRepository.save(user);
        return buildDecryptedUserDto(user);
    }

    public AuthResponse.UserDto updateProfilePhoto(String email, String photoUrl) {
        User user = getUserByEmail(email);
        user.setProfilePhoto(photoUrl);
        user = userRepository.save(user);
        return buildDecryptedUserDto(user);
    }

    public void deleteProfilePhoto(String email) {
        User user = getUserByEmail(email);
        user.setProfilePhoto(null);
        userRepository.save(user);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private AuthResponse.UserDto buildDecryptedUserDto(User user) {
        AuthResponse.UserDto dto = AuthResponse.UserDto.fromEntity(user);
        dto.setName(CryptoUtils.decrypt(user.getName()));
        dto.setEmail(CryptoUtils.decrypt(user.getEmail()));
        dto.setUsername(CryptoUtils.decrypt(user.getUsername()));
        return dto;
    }
}
