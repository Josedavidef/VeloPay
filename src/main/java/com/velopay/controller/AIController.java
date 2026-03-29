package com.velopay.controller;

import com.velopay.service.GeminiAIService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AIController {

    private final GeminiAIService geminiAIService;

    @PostMapping("/chat")
    public ResponseEntity<?> chat(@RequestBody Map<String, Object> request) {
        String message = (String) request.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Collections.singletonMap("error", "El mensaje no puede estar vacío"));
        }

        // Extract conversation history if provided
        List<Map<String, String>> history = null;
        if (request.containsKey("history") && request.get("history") != null) {
            history = (List<Map<String, String>>) request.get("history");
        }

        String reply = geminiAIService.chat(message.trim(), history);

        Map<String, String> response = new HashMap<>();
        response.put("reply", reply);
        return ResponseEntity.ok(response);
    }
}
