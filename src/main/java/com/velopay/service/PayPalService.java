package com.velopay.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Slf4j
@Service
public class PayPalService {

    @Value("${paypal.client-id}")
    private String clientId;

    @Value("${paypal.client-secret}")
    private String clientSecret;

    @Value("${paypal.base-url:https://api-m.sandbox.paypal.com}")
    private String baseUrl;

    private String cachedAccessToken;
    private long tokenExpiresAt = 0;

    @PostConstruct
    public void init() {
        log.info("PayPal Service initialized with base URL: {}", baseUrl);
    }

    /**
     * Get an OAuth2 access token from PayPal using client credentials.
     */
    private String getAccessToken() throws IOException {
        if (cachedAccessToken != null && System.currentTimeMillis() < tokenExpiresAt) {
            return cachedAccessToken;
        }

        URL url = new URL(baseUrl + "/v1/oauth2/token");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");

        String auth = Base64.getEncoder()
                .encodeToString((clientId + ":" + clientSecret).getBytes(StandardCharsets.UTF_8));
        conn.setRequestProperty("Authorization", "Basic " + auth);
        conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        conn.setDoOutput(true);

        try (OutputStream os = conn.getOutputStream()) {
            os.write("grant_type=client_credentials".getBytes(StandardCharsets.UTF_8));
        }

        int status = conn.getResponseCode();
        String responseBody = readStream(status >= 400 ? conn.getErrorStream() : conn.getInputStream());

        if (status != 200) {
            log.error("Failed to get PayPal access token: {}", responseBody);
            throw new RuntimeException("Failed to authenticate with PayPal");
        }

        // Parse access_token and expires_in from JSON manually (avoid extra dependency)
        cachedAccessToken = extractJsonString(responseBody, "access_token");
        String expiresIn = extractJsonString(responseBody, "expires_in");
        if (expiresIn != null) {
            tokenExpiresAt = System.currentTimeMillis() + (Long.parseLong(expiresIn) * 1000) - 60000;
        }

        return cachedAccessToken;
    }

    /**
     * Create a PayPal order for the given amount in USD.
     * Returns the raw JSON response from PayPal (contains order id).
     */
    public String createOrder(double amount) throws IOException {
        String token = getAccessToken();

        URL url = new URL(baseUrl + "/v2/checkout/orders");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setRequestProperty("Prefer", "return=minimal");
        conn.setDoOutput(true);

        String body = "{"
                + "\"intent\":\"CAPTURE\","
                + "\"purchase_units\":[{"
                + "\"amount\":{"
                + "\"currency_code\":\"USD\","
                + "\"value\":\"" + String.format("%.2f", amount) + "\""
                + "}"
                + "}]"
                + "}";

        try (OutputStream os = conn.getOutputStream()) {
            os.write(body.getBytes(StandardCharsets.UTF_8));
        }

        int status = conn.getResponseCode();
        String responseBody = readStream(status >= 400 ? conn.getErrorStream() : conn.getInputStream());

        if (status < 200 || status >= 300) {
            log.error("PayPal create order failed [{}]: {}", status, responseBody);
            throw new RuntimeException("Failed to create PayPal order");
        }

        log.info("PayPal order created successfully");
        return responseBody;
    }

    /**
     * Capture a previously approved PayPal order.
     * Returns the raw JSON response from PayPal.
     */
    public String captureOrder(String orderId) throws IOException {
        String token = getAccessToken();

        URL url = new URL(baseUrl + "/v2/checkout/orders/" + orderId + "/capture");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setRequestProperty("Prefer", "return=minimal");
        conn.setDoOutput(true);

        // Empty body required for capture
        try (OutputStream os = conn.getOutputStream()) {
            os.write("{}".getBytes(StandardCharsets.UTF_8));
        }

        int status = conn.getResponseCode();
        String responseBody = readStream(status >= 400 ? conn.getErrorStream() : conn.getInputStream());

        if (status < 200 || status >= 300) {
            log.error("PayPal capture order failed [{}]: {}", status, responseBody);
            throw new RuntimeException("Failed to capture PayPal order");
        }

        log.info("PayPal order {} captured successfully", orderId);
        return responseBody;
    }

    /**
     * Extract the captured amount from a PayPal capture response.
     */
    public double extractCapturedAmount(String captureResponse) {
        // Navigate: purchase_units[0].payments.captures[0].amount.value
        try {
            String capturesBlock = captureResponse.substring(
                    captureResponse.indexOf("\"captures\""));
            String amountValue = extractJsonString(capturesBlock, "value");
            return Double.parseDouble(amountValue);
        } catch (Exception e) {
            log.warn("Could not parse amount from capture response, returning 0");
            return 0;
        }
    }

    /**
     * Check if the capture response indicates COMPLETED status.
     */
    public boolean isCaptureCompleted(String captureResponse) {
        // The top-level status should be "COMPLETED"
        String status = extractJsonString(captureResponse, "status");
        return "COMPLETED".equals(status);
    }

    // ============== Helpers ==============

    private String readStream(InputStream is) throws IOException {
        if (is == null) return "";
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
        }
        return sb.toString();
    }

    /**
     * Simple JSON string value extractor. Works for flat or first-match keys.
     * For production, use Jackson/Gson instead.
     */
    private String extractJsonString(String json, String key) {
        String search = "\"" + key + "\"";
        int idx = json.indexOf(search);
        if (idx == -1) return null;

        int colonIdx = json.indexOf(':', idx + search.length());
        if (colonIdx == -1) return null;

        // Skip whitespace after colon
        int start = colonIdx + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) {
            start++;
        }

        if (start >= json.length()) return null;

        // Check if value is a quoted string
        if (json.charAt(start) == '"') {
            int end = json.indexOf('"', start + 1);
            if (end == -1) return null;
            return json.substring(start + 1, end);
        }

        // Otherwise it's a number or boolean — read until comma, }, or ]
        int end = start;
        while (end < json.length() && json.charAt(end) != ',' && json.charAt(end) != '}'
                && json.charAt(end) != ']') {
            end++;
        }
        return json.substring(start, end).trim();
    }
}
