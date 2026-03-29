package com.velopay.service;

import com.velopay.document.SupportTicket;
import com.velopay.model.User;
import com.velopay.repository.SupportTicketRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SupportTicketService {

    private final SupportTicketRepository supportTicketRepository;
    private final UserRepository userRepository;

    public List<SupportTicket> getUserTickets(String email) {
        User user = getUserByEmail(email);
        return supportTicketRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    public SupportTicket createTicket(String email, String subject, String message) {
        User user = getUserByEmail(email);
        SupportTicket ticket = SupportTicket.builder()
                .userId(user.getId())
                .subject(subject)
                .message(message)
                .build();
        return supportTicketRepository.save(ticket);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
