package com.velopay.service;

import com.velopay.document.Notification;
import com.velopay.model.User;
import com.velopay.repository.NotificationRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final JavaMailSender mailSender;

    public List<Notification> getNotifications(String email) {
        User user = getUserByEmail(email);
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    public Notification createNotification(String userId, String title, String message, String type) {
        Notification notification = Notification.builder()
                .userId(userId)
                .title(title)
                .message(message)
                .type(type)
                .build();
        return notificationRepository.save(notification);
    }

    public void markAsRead(String email, String notificationId) {
        User user = getUserByEmail(email);
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));

        if (!notification.getUserId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    /**
     * Send a 6-digit device verification code via email.
     */
    public void sendDeviceVerificationEmail(String toEmail, String userName, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(toEmail);
        message.setSubject("VeloPay - Codigo de verificacion de dispositivo");
        message.setText("Hola " + userName + ",\n\n"
                + "Se ha detectado un inicio de sesion desde un nuevo dispositivo.\n\n"
                + "Tu codigo de verificacion es: " + code + "\n\n"
                + "Este codigo expira en 10 minutos.\n\n"
                + "Si no fuiste tu, cambia tu contrasena inmediatamente.\n\n"
                + "- Equipo VeloPay");
        mailSender.send(message);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
