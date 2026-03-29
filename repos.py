import os
import re

repos_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\repository"
models_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\model"
docs_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\document"

def get_base_repo(entity_name, is_doc):
    pkg = "document" if is_doc else "model"
    table_name = entity_name.lower()
    if table_name.endswith("y"):
        table_name = table_name[:-1] + "ies"
    elif table_name.endswith("s"):
        table_name = table_name + "es"
    else:
        table_name = table_name + "s"
        
    # Some special rules based on the original @Table annotations
    special_names = {
        "User": "users", "Transaction": "transactions", "Product": "products",
        "BusinessRequest": "business_requests", "Card": "cards", "Pocket": "pockets",
        "SavingsGoal": "savings_goals", "EscrowOrder": "escrow_orders",
        "PaymentIntent": "payment_intents", "PaymentRequest": "payment_requests",
        "DeviceToken": "device_tokens", "ActivityLog": "activity_logs",
        "KYCData": "kyc_data", "Notification": "notifications", "SupportTicket": "support_tickets"
    }
    
    node_name = special_names.get(entity_name, table_name)
    
    return f'''package com.velopay.repository;

import com.google.firebase.database.*;
import com.velopay.{pkg}.{entity_name};
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;

@Repository
public class {entity_name}Repository {{

    private final DatabaseReference ref;

    public {entity_name}Repository() {{
        this.ref = FirebaseDatabase.getInstance().getReference("{node_name}");
    }}

    public {entity_name} save({entity_name} entity) {{
        if (entity.getId() == null) {{
            String key = ref.push().getKey();
            entity.setId(key);
        }}
        try {{
            CompletableFuture<Void> future = new CompletableFuture<>();
            ref.child(entity.getId()).setValue(entity, (error, _ref) -> {{
                if (error != null) future.completeExceptionally(error.toException());
                else future.complete(null);
            }});
            future.get();
            return entity;
        }} catch (Exception e) {{
            throw new RuntimeException("Error saving {entity_name}", e);
        }}
    }}

    public Optional<{entity_name}> findById(String id) {{
        if (id == null) return Optional.empty();
        try {{
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.child(id).addListenerForSingleValueEvent(new ValueEventListener() {{
                @Override public void onDataChange(DataSnapshot snapshot) {{ future.complete(snapshot); }}
                @Override public void onCancelled(DatabaseError error) {{ future.completeExceptionally(error.toException()); }}
            }});
            DataSnapshot snapshot = future.get();
            if (snapshot.exists()) {{
                {entity_name} entity = snapshot.getValue({entity_name}.class);
                if (entity != null && entity.getId() == null) entity.setId(snapshot.getKey());
                return Optional.ofNullable(entity);
            }}
            return Optional.empty();
        }} catch (Exception e) {{
            return Optional.empty();
        }}
    }}

    public List<{entity_name}> findAll() {{
        try {{
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.addListenerForSingleValueEvent(new ValueEventListener() {{
                @Override public void onDataChange(DataSnapshot snapshot) {{ future.complete(snapshot); }}
                @Override public void onCancelled(DatabaseError error) {{ future.completeExceptionally(error.toException()); }}
            }});
            DataSnapshot snapshot = future.get();
            List<{entity_name}> list = new ArrayList<>();
            for (DataSnapshot child : snapshot.getChildren()) {{
                {entity_name} entity = child.getValue({entity_name}.class);
                if (entity != null) {{
                    if(entity.getId() == null) entity.setId(child.getKey());
                    list.add(entity);
                }}
            }}
            return list;
        }} catch (Exception e) {{
            return new ArrayList<>();
        }}
    }}
    
    public void delete({entity_name} entity) {{
        if (entity != null && entity.getId() != null) {{
            deleteById(entity.getId());
        }}
    }}
    
    public void deleteById(String id) {{
        try {{
            CompletableFuture<Void> future = new CompletableFuture<>();
            ref.child(id).removeValue((error, _ref) -> {{
                if (error != null) future.completeExceptionally(error.toException());
                else future.complete(null);
            }});
            future.get();
        }} catch (Exception e) {{
            throw new RuntimeException("Error deleting {entity_name}", e);
        }}
    }}

    protected List<{entity_name}> findByFieldEq(String field, Object value) {{
        try {{
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            Query query = ref.orderByChild(field);
            
            if (value instanceof String) query = query.equalTo((String) value);
            else if (value instanceof Double) query = query.equalTo((Double) value);
            else if (value instanceof Boolean) query = query.equalTo((Boolean) value);
            
            query.addListenerForSingleValueEvent(new ValueEventListener() {{
                @Override public void onDataChange(DataSnapshot snapshot) {{ future.complete(snapshot); }}
                @Override public void onCancelled(DatabaseError error) {{ future.completeExceptionally(error.toException()); }}
            }});
            
            DataSnapshot snapshot = future.get();
            List<{entity_name}> list = new ArrayList<>();
            for (DataSnapshot child : snapshot.getChildren()) {{
                {entity_name} entity = child.getValue({entity_name}.class);
                if (entity != null) {{
                    if(entity.getId() == null) entity.setId(child.getKey());
                    list.add(entity);
                }}
            }}
            return list;
        }} catch (Exception e) {{
            return new ArrayList<>();
        }}
    }}
    
    public boolean existsByFieldString(String field, String value) {{
        try {{
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.orderByChild(field).equalTo(value).addListenerForSingleValueEvent(new ValueEventListener() {{
                @Override public void onDataChange(DataSnapshot snapshot) {{ future.complete(snapshot); }}
                @Override public void onCancelled(DatabaseError error) {{ future.completeExceptionally(error.toException()); }}
            }});
            DataSnapshot snapshot = future.get();
            return snapshot.exists();
        }} catch (Exception e) {{
            return false;
        }}
    }}
'''

# Process each interface and map its specific methods to the base implementations
import os

custom_methods = {
    "User": '''
    public Optional<User> findByEmail(String email) { 
        return findByFieldEq("email", email).stream().findFirst(); 
    }
    public Optional<User> findByUsername(String username) { 
        return findByFieldEq("username", username).stream().findFirst(); 
    }
    public Optional<User> findByGoogleId(String googleId) { 
        return findByFieldEq("googleId", googleId).stream().findFirst(); 
    }
    public boolean existsByUsername(String username) { return existsByFieldString("username", username); }
    public boolean existsByEmail(String email) { return existsByFieldString("email", email); }
''',
    "Transaction": '''
    public List<Transaction> findByUserIdOrderByDateDesc(String userId) {
        List<Transaction> txs = findByFieldEq("userId", userId);
        txs.sort((a,b) -> b.getDate().compareTo(a.getDate())); // desc string
        return txs;
    }
    public List<Transaction> findTop5ByUserIdOrderByDateDesc(String userId) {
        List<Transaction> txs = findByUserIdOrderByDateDesc(userId);
        return txs.size() > 5 ? txs.subList(0, 5) : txs;
    }
''',
    "Product": '''
    public List<Product> findBySellerId(String sellerId) { return findByFieldEq("sellerId", sellerId); }
    public List<Product> findByStatus(String status) { return findByFieldEq("status", status); }
    public List<Product> findBySellerIdAndStatus(String sellerId, String status) {
        return findBySellerId(sellerId).stream()
            .filter(p -> status.equals(p.getStatus()))
            .collect(java.util.stream.Collectors.toList());
    }
''',
    "EscrowOrder": '''
    public List<EscrowOrder> findByBuyerId(String buyerId) { return findByFieldEq("buyerId", buyerId); }
    public List<EscrowOrder> findBySellerId(String sellerId) { return findByFieldEq("sellerId", sellerId); }
    public List<EscrowOrder> findByStatus(String status) { return findByFieldEq("status", status); }
    public List<EscrowOrder> findByBuyerIdOrSellerId(String buyerId, String sellerId) {
        List<EscrowOrder> orders = findByBuyerId(buyerId);
        List<EscrowOrder> sellerOrders = findBySellerId(sellerId);
        orders.addAll(sellerOrders);
        return new ArrayList<>(new java.util.HashSet<>(orders)); // deduplicate
    }
''',
    "BusinessRequest": '''
    public List<BusinessRequest> findByUserId(String userId) { return findByFieldEq("userId", userId); }
    public Optional<BusinessRequest> findByUserIdAndStatus(String userId, String status) {
        return findByUserId(userId).stream()
            .filter(b -> status.equals(b.getStatus()))
            .findFirst();
    }
    public List<BusinessRequest> findByStatus(String status) { return findByFieldEq("status", status); }
''',
    "Card": '''
    public List<Card> findByUserId(String userId) { return findByFieldEq("userId", userId); }
    public Optional<Card> findByIdAndUserId(String id, String userId) {
        return findById(id).filter(c -> userId.equals(c.getUserId()));
    }
    public boolean existsByCardNumber(String cardNumber) { return existsByFieldString("cardNumber", cardNumber); }
''',
    "Pocket": '''
    public List<Pocket> findByUserId(String userId) { return findByFieldEq("userId", userId); }
''',
    "SavingsGoal": '''
    public List<SavingsGoal> findByUserId(String userId) { return findByFieldEq("userId", userId); }
    public List<SavingsGoal> findByUserIdAndStatus(String userId, String status) {
        return findByUserId(userId).stream()
            .filter(sg -> status.equals(sg.getStatus()))
            .collect(java.util.stream.Collectors.toList());
    }
''',
    "PaymentIntent": '''
    public Optional<PaymentIntent> findByStripePaymentIntentId(String stripePaymentIntentId) {
        return findByFieldEq("stripePaymentIntentId", stripePaymentIntentId).stream().findFirst();
    }
''',
    "PaymentRequest": '''
    public List<PaymentRequest> findByTargetIdAndStatusOrderByCreatedAtDesc(String targetId, String status) {
        List<PaymentRequest> reqs = findByFieldEq("targetId", targetId).stream()
            .filter(r -> status.equals(r.getStatus()))
            .collect(java.util.stream.Collectors.toList());
        reqs.sort((a,b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        return reqs;
    }
    public List<PaymentRequest> findByRequesterIdOrderByCreatedAtDesc(String requesterId) {
        List<PaymentRequest> reqs = findByFieldEq("requesterId", requesterId);
        reqs.sort((a,b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        return reqs;
    }
''',
    "DeviceToken": '''
    public Optional<DeviceToken> findByUserIdAndDeviceFingerprint(String userId, String deviceFingerprint) {
        return findByFieldEq("userId", userId).stream()
            .filter(t -> deviceFingerprint.equals(t.getDeviceFingerprint()))
            .findFirst();
    }
    public List<DeviceToken> findByUserId(String userId) { return findByFieldEq("userId", userId); }
    public Optional<DeviceToken> findByUserIdAndVerificationCode(String userId, String verificationCode) {
        return findByFieldEq("userId", userId).stream()
            .filter(t -> verificationCode.equals(t.getVerificationCode()))
            .findFirst();
    }
''',
    "ActivityLog": '''
    public List<ActivityLog> findByUserIdOrderByTimestampDesc(String userId) {
        List<ActivityLog> logs = findByFieldEq("userId", userId);
        logs.sort((a,b) -> b.getTimestamp().compareTo(a.getTimestamp()));
        return logs;
    }
''',
    "KYCData": '''
    public Optional<KYCData> findByUserId(String userId) {
        return findByFieldEq("userId", userId).stream().findFirst();
    }
''',
    "Notification": '''
    public List<Notification> findByUserIdOrderByCreatedAtDesc(String userId) {
        List<Notification> notifs = findByFieldEq("userId", userId);
        notifs.sort((a,b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        return notifs;
    }
''',
    "SupportTicket": '''
    public List<SupportTicket> findByUserIdOrderByCreatedAtDesc(String userId) {
        List<SupportTicket> tickets = findByFieldEq("userId", userId);
        tickets.sort((a,b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        return tickets;
    }
'''
}

for root, _, files in os.walk(repos_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        entity_name = f.replace("Repository.java", "")
        
        is_doc = entity_name in ["ActivityLog", "KYCData", "Notification", "SupportTicket"]
        
        content = get_base_repo(entity_name, is_doc)
        if entity_name in custom_methods:
            content += custom_methods[entity_name]
        
        content += "\n}\n"
        
        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

print("Repositories completely rewritten for Firebase!")
