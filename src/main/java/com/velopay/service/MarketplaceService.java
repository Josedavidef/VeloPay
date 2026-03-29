package com.velopay.service;

import com.velopay.model.*;
import com.velopay.repository.*;
import com.velopay.util.CryptoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class MarketplaceService {

    private final BusinessRequestRepository businessRequestRepository;
    private final ProductRepository productRepository;
    private final EscrowOrderRepository escrowOrderRepository;
    private final UserRepository userRepository;

    private static final double COMMISSION_RATE = 0.02; // 2%

    // ======================== Business Requests ========================

    public BusinessRequest submitBusinessRequest(String email, Map<String, Object> request) {
        User user = getUserByEmail(email);

        // Check if user already has a pending or approved request
        if (user.getSellerApproved() != null && user.getSellerApproved()) {
            throw new RuntimeException("You are already an approved seller");
        }

        BusinessRequest br = BusinessRequest.builder()
                .userId(user.getId())
                .businessName((String) request.get("businessName"))
                .businessDescription((String) request.get("businessDescription"))
                .status("pending")
                .build();

        return businessRequestRepository.save(br);
    }

    public List<BusinessRequest> getMyBusinessRequests(String email) {
        User user = getUserByEmail(email);
        return businessRequestRepository.findByUserId(user.getId());
    }

    public Map<String, Object> approveBusinessRequest(String requestId) {
        BusinessRequest br = businessRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        br.setStatus("approved");
        br.setReviewedAt(LocalDateTime.now().toString());
        businessRequestRepository.save(br);

        User user = userRepository.findById(br.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setSellerApproved(true);
        userRepository.save(user);

        Map<String, Object> res = new java.util.HashMap<>();
        res.put("id", br.getId());
        res.put("status", br.getStatus());
        res.put("businessName", br.getBusinessName());
        return res;
    }

    public Map<String, Object> rejectBusinessRequest(String requestId, String notes) {
        BusinessRequest br = businessRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        br.setStatus("rejected");
        br.setReviewedAt(LocalDateTime.now().toString());
        br.setAdminNotes(notes);
        businessRequestRepository.save(br);

        Map<String, Object> res = new java.util.HashMap<>();
        res.put("id", br.getId());
        res.put("status", br.getStatus());
        res.put("businessName", br.getBusinessName());
        return res;
    }

    public List<BusinessRequest> getPendingRequests() {
        return businessRequestRepository.findByStatus("pending");
    }

    // ======================== Products ========================

    public Product createProduct(String email, Map<String, Object> request) {
        User user = getUserByEmail(email);
        if (user.getSellerApproved() == null || !user.getSellerApproved()) {
            throw new RuntimeException("You must be an approved seller to create products");
        }

        Integer stock = null;
        if (request.containsKey("stock") && request.get("stock") != null) {
            stock = Integer.valueOf(request.get("stock").toString());
        }

        Product product = Product.builder()
                .sellerId(user.getId())
                .name((String) request.get("name"))
                .description((String) request.get("description"))
                .price(Double.valueOf(request.get("price").toString()))
                .imageUrl((String) request.get("imageUrl"))
                .imageData((String) request.get("imageData"))
                .stock(stock)
                .status("active")
                .build();

        return productRepository.save(product);
    }

    public List<Product> getMyProducts(String email) {
        User user = getUserByEmail(email);
        List<Product> products = productRepository.findBySellerId(user.getId()).stream()
                .filter(p -> !"deleted".equals(p.getStatus()))
                .collect(java.util.stream.Collectors.toList());
        products.forEach(p -> populateProductSellerInfo(p));
        return products;
    }

    public List<Product> getAllActiveProducts() {
        List<Product> products = productRepository.findByStatus("active");
        products.forEach(p -> populateProductSellerInfo(p));
        return products;
    }

    public Product updateProduct(String email, String productId, Map<String, Object> request) {
        User user = getUserByEmail(email);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        if (!product.getSellerId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized");
        }

        if (request.containsKey("name")) product.setName((String) request.get("name"));
        if (request.containsKey("description")) product.setDescription((String) request.get("description"));
        if (request.containsKey("price")) product.setPrice(Double.valueOf(request.get("price").toString()));
        if (request.containsKey("imageUrl")) product.setImageUrl((String) request.get("imageUrl"));
        if (request.containsKey("imageData")) product.setImageData((String) request.get("imageData"));
        if (request.containsKey("status")) product.setStatus((String) request.get("status"));
        if (request.containsKey("stock")) {
            product.setStock(request.get("stock") != null ? Integer.valueOf(request.get("stock").toString()) : null);
        }

        return productRepository.save(product);
    }

    public void deleteProduct(String email, String productId) {
        User seller = getUserByEmail(email);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        if (!product.getSellerId().equals(seller.getId())) {
            throw new RuntimeException("You can only delete your own products");
        }

        product.setStatus("deleted");
        productRepository.save(product);
    }

    // ======================== Escrow Orders ========================

    public EscrowOrder purchaseProduct(String email, String productId, int quantity) {
        User buyer = getUserByEmail(email);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        if (!"active".equals(product.getStatus())) {
            throw new RuntimeException("Product is not available");
        }

        if (quantity < 1) {
            throw new RuntimeException("Quantity must be at least 1");
        }

        // Check stock
        if (product.getStock() != null && product.getStock() < quantity) {
            throw new RuntimeException("Not enough stock. Available: " + product.getStock());
        }

        User seller = userRepository.findById(product.getSellerId()).orElse(null);

        if (buyer.getId().equals(seller.getId())) {
            throw new RuntimeException("You cannot buy your own product");
        }

        double amount = product.getPrice() * quantity;
        double commission = amount * COMMISSION_RATE;

        if (buyer.getBalance() < amount) {
            throw new RuntimeException("Insufficient funds");
        }

        // Deduct stock if applicable
        if (product.getStock() != null) {
            product.setStock(product.getStock() - quantity);
            if (product.getStock() <= 0) {
                product.setStatus("paused"); // out of stock
            }
            productRepository.save(product);
        }

        // Deduct from buyer (money is held in escrow)
        buyer.setBalance(buyer.getBalance() - amount);
        userRepository.save(buyer);

        // Generate 6-digit PIN
        String pin = String.format("%06d", new java.util.Random().nextInt(999999));

        EscrowOrder order = EscrowOrder.builder()
                .buyerId(buyer.getId())
                .sellerId(seller.getId())
                .productId(product.getId())
                .amount(amount)
                .commission(commission)
                .quantity(quantity)
                .confirmationPin(pin)
                .status("held")
                .build();

        return escrowOrderRepository.save(order);
    }

    public EscrowOrder claimEscrow(String email, String orderId, String pin) {
        User sellerReq = getUserByEmail(email);
        EscrowOrder order = escrowOrderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getSellerId().equals(sellerReq.getId())) {
            throw new RuntimeException("Only the seller can claim funds");
        }

        if (!"held".equals(order.getStatus())) {
            throw new RuntimeException("Order is not in held status");
        }

        if (order.getConfirmationPin() == null || !order.getConfirmationPin().equals(pin)) {
            throw new RuntimeException("PIN inválido");
        }

        // Release funds to seller minus commission
        User seller = userRepository.findById(order.getSellerId())
                .orElseThrow(() -> new RuntimeException("Seller not found"));
        double sellerPayout = order.getAmount() - order.getCommission();
        seller.setBalance(seller.getBalance() + sellerPayout);
        userRepository.save(seller);

        // Add commission to admin balance
        User admin = userRepository.findAll().stream()
                .filter(u -> "admin".equalsIgnoreCase(u.getRole()))
                .findFirst().orElse(null);
        if (admin != null) {
            admin.setCommissionBalance(
                    (admin.getCommissionBalance() != null ? admin.getCommissionBalance() : 0.0)
                            + order.getCommission());
            userRepository.save(admin);
        }

        order.setStatus("released");
        order.setReleasedAt(LocalDateTime.now().toString());
        return escrowOrderRepository.save(order);
    }

    public EscrowOrder requestRefund(String email, String orderId) {
        User buyer = getUserByEmail(email);
        EscrowOrder order = escrowOrderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getBuyerId().equals(buyer.getId())) {
            throw new RuntimeException("Only the buyer can request a refund");
        }

        if (!"held".equals(order.getStatus())) {
            throw new RuntimeException("Order is not in held status");
        }

        order.setStatus("refund_requested");
        return escrowOrderRepository.save(order);
    }

    public EscrowOrder confirmRefund(String email, String orderId) {
        User seller = getUserByEmail(email);
        EscrowOrder order = escrowOrderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getSellerId().equals(seller.getId())) {
            throw new RuntimeException("Only the seller can confirm a refund");
        }

        if (!"refund_requested".equals(order.getStatus())) {
            throw new RuntimeException("No refund has been requested for this order");
        }

        // Return money to buyer
        User buyer = userRepository.findById(order.getBuyerId())
                .orElseThrow(() -> new RuntimeException("Buyer not found"));
        buyer.setBalance(buyer.getBalance() + order.getAmount());
        userRepository.save(buyer);

        order.setStatus("refunded");
        order.setRefundedAt(LocalDateTime.now().toString());
        return escrowOrderRepository.save(order);
    }

    public EscrowOrder cancelOrder(String email, String orderId) {
        User buyer = getUserByEmail(email);
        EscrowOrder order = escrowOrderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getBuyerId().equals(buyer.getId())) {
            throw new RuntimeException("Solo el comprador puede cancelar este pedido");
        }

        if (!"held".equals(order.getStatus())) {
            throw new RuntimeException("El pedido no se puede cancelar porque ya fue procesado");
        }

        // Return money to buyer
        buyer.setBalance(buyer.getBalance() + order.getAmount());
        userRepository.save(buyer);

        // Restore stock
        Product product = productRepository.findById(order.getProductId()).orElse(null);
        if (product.getStock() != null) {
            product.setStock(product.getStock() + order.getQuantity());
            if ("paused".equals(product.getStatus()) && product.getStock() > 0) {
                product.setStatus("active");
            }
            productRepository.save(product);
        }

        order.setStatus("cancelled");
        order.setRejectionReason("Cancelado por el comprador");
        return escrowOrderRepository.save(order);
    }

    public EscrowOrder rejectOrder(String email, String orderId, String reason) {
        User seller = getUserByEmail(email);
        EscrowOrder order = escrowOrderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getSellerId().equals(seller.getId())) {
            throw new RuntimeException("Solo el vendedor puede rechazar este pedido");
        }

        if (!"held".equals(order.getStatus())) {
            throw new RuntimeException("El pedido no se puede rechazar porque ya fue procesado");
        }

        if (reason == null || reason.trim().isEmpty()) {
            throw new RuntimeException("Debe proporcionar un motivo de rechazo");
        }

        // Return money to buyer
        User buyer = userRepository.findById(order.getBuyerId())
                .orElseThrow(() -> new RuntimeException("Buyer not found"));
        buyer.setBalance(buyer.getBalance() + order.getAmount());
        userRepository.save(buyer);

        // Restore stock
        Product product = productRepository.findById(order.getProductId()).orElse(null);
        if (product.getStock() != null) {
            product.setStock(product.getStock() + order.getQuantity());
            if ("paused".equals(product.getStatus()) && product.getStock() > 0) {
                product.setStatus("active");
            }
            productRepository.save(product);
        }

        order.setStatus("rejected");
        order.setRejectionReason(reason);
        return escrowOrderRepository.save(order);
    }

    public List<EscrowOrder> getMyOrders(String email) {
        User user = getUserByEmail(email);
        List<EscrowOrder> orders = escrowOrderRepository.findByBuyerIdOrSellerId(user.getId(), user.getId());
        orders.forEach(o -> populateOrderInfo(o));
        return orders;
    }

    public List<EscrowOrder> getMyPurchases(String email) {
        User user = getUserByEmail(email);
        List<EscrowOrder> orders = escrowOrderRepository.findByBuyerId(user.getId());
        orders.forEach(o -> populateOrderInfo(o));
        return orders;
    }

    public List<EscrowOrder> getSellerOrders(String email) {
        User user = getUserByEmail(email);
        List<EscrowOrder> orders = escrowOrderRepository.findBySellerId(user.getId());
        orders.forEach(o -> populateOrderInfo(o));
        return orders;
    }

    public Product getProductById(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
    }

    // ======================== Helpers ========================

    private void populateProductSellerInfo(Product product) {
        if (userRepository.findById(product.getSellerId()).orElse(null) != null) {
            product.setSellerName(userRepository.findById(product.getSellerId()).orElse(null).getName() != null
                    ? CryptoUtils.decrypt(userRepository.findById(product.getSellerId()).orElse(null).getName()) : "Vendedor");
            product.setSellerUsername(userRepository.findById(product.getSellerId()).orElse(null).getUsername() != null
                    ? CryptoUtils.decrypt(userRepository.findById(product.getSellerId()).orElse(null).getUsername()) : "vendedor");
        }
    }

    private void populateOrderInfo(EscrowOrder order) {
        if (userRepository.findById(order.getBuyerId()).orElse(null) != null) {
            order.setBuyerName(userRepository.findById(order.getBuyerId()).orElse(null).getName() != null
                    ? CryptoUtils.decrypt(userRepository.findById(order.getBuyerId()).orElse(null).getName()) : "Comprador");
        }
        if (userRepository.findById(order.getSellerId()).orElse(null) != null) {
            order.setSellerName(userRepository.findById(order.getSellerId()).orElse(null).getName() != null
                    ? CryptoUtils.decrypt(userRepository.findById(order.getSellerId()).orElse(null).getName()) : "Vendedor");
        }
        if (productRepository.findById(order.getProductId()).orElse(null) != null) {
            order.setProductName(productRepository.findById(order.getProductId()).orElse(null).getName());
        }
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(CryptoUtils.encrypt(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
