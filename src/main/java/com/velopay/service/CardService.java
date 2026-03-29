package com.velopay.service;

import com.velopay.dto.CardDto;
import com.velopay.model.Card;
import com.velopay.model.User;
import com.velopay.repository.CardRepository;
import com.velopay.repository.UserRepository;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CardService {

    private final CardRepository cardRepository;
    private final UserRepository userRepository;

    public List<CardDto> getUserCards(String email) {
        User user = getUserByEmail(email);
        return cardRepository.findByUserId(user.getId()).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public CardDto addCard(String email, CardDto cardDto) {
        User user = getUserByEmail(email);

        String encryptedNumber = CryptoUtils.encrypt(cardDto.getNumber().replaceAll("\\s+", ""));

        if (cardRepository.existsByCardNumber(encryptedNumber)) {
            throw new RuntimeException("Card is already registered.");
        }

        Card card = Card.builder()
                .userId(user.getId())
                .cardNumber(encryptedNumber)
                .cardHolder(CryptoUtils.encrypt(cardDto.getHolder()))
                .expiry(cardDto.getExpiry())
                .balance(1000000.0) // Mock initial balance
                .build();

        card = cardRepository.save(card);

        return convertToDto(card);
    }

    public void deleteCard(String email, String cardId) {
        User user = getUserByEmail(email);
        Card card = cardRepository.findByIdAndUserId(cardId, user.getId())
                .orElseThrow(() -> new RuntimeException("Card not found"));

        cardRepository.delete(card);
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private CardDto convertToDto(Card card) {
        CardDto dto = new CardDto();
        dto.setId(card.getId());
        dto.setHolder(CryptoUtils.decrypt(card.getCardHolder()));
        dto.setNumber(CryptoUtils.decrypt(card.getCardNumber()));
        dto.setExpiry(card.getExpiry());
        return dto;
    }
}
