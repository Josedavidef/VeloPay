package com.velopay.security;

import com.velopay.model.User;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final UserRepository userRepository;
    private final JwtTokenProvider tokenProvider;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {

        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        String picture = oAuth2User.getAttribute("picture");
        String googleId = oAuth2User.getAttribute("sub");

        String encryptedEmail = CryptoUtils.encrypt(email);
        Optional<User> userOpt = userRepository.findByEmail(encryptedEmail);

        User user;
        if (userOpt.isPresent()) {
            user = userOpt.get();
            // Update photo if changed, though we might not want to override user uploads.
        } else {
            // Create user
            String baseUsername = email.split("@")[0].toLowerCase();
            String uniqueUsername = baseUsername + (System.currentTimeMillis() % 1000);

            user = User.builder()
                    .email(encryptedEmail)
                    .name(CryptoUtils.encrypt(name))
                    .username(CryptoUtils.encrypt(uniqueUsername))
                    .authProvider("google")
                    .googleId(googleId)
                    .profilePhoto(picture)
                    .role("user")
                    .balance(0.0)
                    .status("active")
                    .build();
            user = userRepository.save(user);
        }

        String token = tokenProvider.generateTokenFromEmail(email);

        // Redirect to frontend with token
        String targetUrl = UriComponentsBuilder.fromUriString("http://localhost:3000/index.html")
                .queryParam("token", token)
                .build().toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
