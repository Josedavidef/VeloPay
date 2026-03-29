package com.velopay.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Slf4j
@Service
public class GeminiAIService {

    @Value("${gemini.api-key}")
    private String apiKey;

    @Value("${gemini.model}")
    private String model;

    private final RestTemplate restTemplate = new RestTemplate();

    private static final String GEMINI_API_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s";

    private static final String SYSTEM_PROMPT =
            "Eres el asistente virtual de VeloPay, una billetera digital moderna. " +
            "Tu nombre es 'Asistente VeloPay IA'. " +
            "Ayudas a los usuarios con dudas sobre: " +
            "- Cómo enviar y recibir dinero " +
            "- Cómo depositar fondos (PayPal, tarjetas) " +
            "- Cómo funciona el marketplace y las compras con escrow " +
            "- Metas de ahorro y bolsillos " +
            "- Presupuestos mensuales " +
            "- Seguridad (2FA, verificación KYC) " +
            "- Tarjetas vinculadas " +
            "- Códigos QR y links de pago " +
            "Responde SIEMPRE en español. Sé amable, conciso y profesional. " +
            "Si te preguntan algo que no está relacionado con VeloPay o finanzas personales, " +
            "responde educadamente que solo puedes ayudar con temas de la billetera digital. " +
            "Usa emojis ocasionalmente para hacer la conversación amigable. " +
            "Mantén las respuestas cortas (máximo 3-4 oraciones) a menos que el usuario pida más detalle.";

    public String chat(String userMessage, List<Map<String, String>> conversationHistory) {
        try {
            String url = String.format(GEMINI_API_URL, model, apiKey);

            // Build contents array with conversation history
            List<Map<String, Object>> contents = new ArrayList<>();

            // Add system instruction as first user message if no history
            if (conversationHistory == null || conversationHistory.isEmpty()) {
                Map<String, Object> systemMsg = new HashMap<>();
                systemMsg.put("role", "user");
                List<Map<String, String>> systemParts = new ArrayList<>();
                Map<String, String> systemPart = new HashMap<>();
                systemPart.put("text", "Instrucciones del sistema: " + SYSTEM_PROMPT +
                        "\n\nAhora responde al siguiente mensaje del usuario:");
                systemParts.add(systemPart);
                systemMsg.put("parts", systemParts);
                contents.add(systemMsg);

                // Fake model acknowledgment
                Map<String, Object> modelAck = new HashMap<>();
                modelAck.put("role", "model");
                List<Map<String, String>> ackParts = new ArrayList<>();
                Map<String, String> ackPart = new HashMap<>();
                ackPart.put("text", "Entendido, soy el Asistente VeloPay IA. ¿En qué puedo ayudarte?");
                ackParts.add(ackPart);
                modelAck.put("parts", ackParts);
                contents.add(modelAck);
            } else {
                // Add system context at start
                Map<String, Object> systemMsg = new HashMap<>();
                systemMsg.put("role", "user");
                List<Map<String, String>> sp = new ArrayList<>();
                Map<String, String> spart = new HashMap<>();
                spart.put("text", "Instrucciones del sistema: " + SYSTEM_PROMPT);
                sp.add(spart);
                systemMsg.put("parts", sp);
                contents.add(systemMsg);

                Map<String, Object> modelAck = new HashMap<>();
                modelAck.put("role", "model");
                List<Map<String, String>> ap = new ArrayList<>();
                Map<String, String> apart = new HashMap<>();
                apart.put("text", "Entendido.");
                ap.add(apart);
                modelAck.put("parts", ap);
                contents.add(modelAck);

                // Add conversation history
                for (Map<String, String> msg : conversationHistory) {
                    Map<String, Object> entry = new HashMap<>();
                    entry.put("role", "user".equals(msg.get("role")) ? "user" : "model");
                    List<Map<String, String>> parts = new ArrayList<>();
                    Map<String, String> part = new HashMap<>();
                    part.put("text", msg.get("text"));
                    parts.add(part);
                    entry.put("parts", parts);
                    contents.add(entry);
                }
            }

            // Add current user message
            Map<String, Object> userMsg = new HashMap<>();
            userMsg.put("role", "user");
            List<Map<String, String>> userParts = new ArrayList<>();
            Map<String, String> userPart = new HashMap<>();
            userPart.put("text", userMessage);
            userParts.add(userPart);
            userMsg.put("parts", userParts);
            contents.add(userMsg);

            // Build request body
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", contents);

            // Safety & generation config
            Map<String, Object> generationConfig = new HashMap<>();
            generationConfig.put("temperature", 0.7);
            generationConfig.put("maxOutputTokens", 500);
            requestBody.put("generationConfig", generationConfig);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

            if (response.getBody() != null) {
                List<Map<String, Object>> candidates =
                        (List<Map<String, Object>>) response.getBody().get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    Map<String, Object> content =
                            (Map<String, Object>) candidates.get(0).get("content");
                    List<Map<String, String>> parts =
                            (List<Map<String, String>>) content.get("parts");
                    if (parts != null && !parts.isEmpty()) {
                        return parts.get(0).get("text");
                    }
                }
            }

            return "Lo siento, no pude procesar tu mensaje. Intenta de nuevo. 😊";

        } catch (Exception e) {
            log.error("Error calling Gemini API: {}", e.getMessage(), e);
            return "Hubo un error al conectar con el servicio de IA. Por favor intenta de nuevo en unos momentos. 🔄";
        }
    }
}
