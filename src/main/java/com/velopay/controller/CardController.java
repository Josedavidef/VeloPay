package com.velopay.controller;

import com.velopay.dto.CardDto;
import com.velopay.service.CardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/cards")
@RequiredArgsConstructor
public class CardController {

    private final CardService cardService;

    @GetMapping
    public ResponseEntity<List<CardDto>> getCards(Authentication authentication) {
        return ResponseEntity.ok(cardService.getUserCards(authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<?> addCard(Authentication authentication, @RequestBody CardDto request) {
        try {
            CardDto addedCard = cardService.addCard(authentication.getName(), request);
            return ResponseEntity.ok(addedCard);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{cardId}")
    public ResponseEntity<?> deleteCard(Authentication authentication, @PathVariable String cardId) {
        try {
            cardService.deleteCard(authentication.getName(), cardId);
            return ResponseEntity.ok().body(Collections.singletonMap("message", "Card deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", e.getMessage()));
        }
    }
}
