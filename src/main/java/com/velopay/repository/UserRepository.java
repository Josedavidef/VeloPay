package com.velopay.repository;

import com.google.firebase.database.*;
import com.velopay.model.User;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;

@Repository
public class UserRepository {

    private final DatabaseReference ref;

    public UserRepository(FirebaseDatabase firebaseDatabase) {
        this.ref = firebaseDatabase.getReference("users");
    }

    public User save(User entity) {
        if (entity.getId() == null) {
            String key = ref.push().getKey();
            entity.setId(key);
        }
        try {
            CompletableFuture<Void> future = new CompletableFuture<>();
            ref.child(entity.getId()).setValue(entity, (error, _ref) -> {
                if (error != null) future.completeExceptionally(error.toException());
                else future.complete(null);
            });
            future.get();
            return entity;
        } catch (Exception e) {
            throw new RuntimeException("Error saving User", e);
        }
    }

    public Optional<User> findById(String id) {
        if (id == null) return Optional.empty();
        try {
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.child(id).addListenerForSingleValueEvent(new ValueEventListener() {
                @Override public void onDataChange(DataSnapshot snapshot) { future.complete(snapshot); }
                @Override public void onCancelled(DatabaseError error) { future.completeExceptionally(error.toException()); }
            });
            DataSnapshot snapshot = future.get();
            if (snapshot.exists()) {
                User entity = snapshot.getValue(User.class);
                if (entity != null && entity.getId() == null) entity.setId(snapshot.getKey());
                return Optional.ofNullable(entity);
            }
            return Optional.empty();
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    public List<User> findAll() {
        try {
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.addListenerForSingleValueEvent(new ValueEventListener() {
                @Override public void onDataChange(DataSnapshot snapshot) { future.complete(snapshot); }
                @Override public void onCancelled(DatabaseError error) { future.completeExceptionally(error.toException()); }
            });
            DataSnapshot snapshot = future.get();
            List<User> list = new ArrayList<>();
            for (DataSnapshot child : snapshot.getChildren()) {
                User entity = child.getValue(User.class);
                if (entity != null) {
                    if(entity.getId() == null) entity.setId(child.getKey());
                    list.add(entity);
                }
            }
            return list;
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }
    
    public void delete(User entity) {
        if (entity != null && entity.getId() != null) {
            deleteById(entity.getId());
        }
    }
    
    public void deleteById(String id) {
        try {
            CompletableFuture<Void> future = new CompletableFuture<>();
            ref.child(id).removeValue((error, _ref) -> {
                if (error != null) future.completeExceptionally(error.toException());
                else future.complete(null);
            });
            future.get();
        } catch (Exception e) {
            throw new RuntimeException("Error deleting User", e);
        }
    }

    protected List<User> findByFieldEq(String field, Object value) {
        try {
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            Query query = ref.orderByChild(field);
            
            if (value instanceof String) query = query.equalTo((String) value);
            else if (value instanceof Double) query = query.equalTo((Double) value);
            else if (value instanceof Boolean) query = query.equalTo((Boolean) value);
            
            query.addListenerForSingleValueEvent(new ValueEventListener() {
                @Override public void onDataChange(DataSnapshot snapshot) { future.complete(snapshot); }
                @Override public void onCancelled(DatabaseError error) { future.completeExceptionally(error.toException()); }
            });
            
            DataSnapshot snapshot = future.get();
            List<User> list = new ArrayList<>();
            for (DataSnapshot child : snapshot.getChildren()) {
                User entity = child.getValue(User.class);
                if (entity != null) {
                    if(entity.getId() == null) entity.setId(child.getKey());
                    list.add(entity);
                }
            }
            return list;
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }
    
    public boolean existsByFieldString(String field, String value) {
        try {
            CompletableFuture<DataSnapshot> future = new CompletableFuture<>();
            ref.orderByChild(field).equalTo(value).addListenerForSingleValueEvent(new ValueEventListener() {
                @Override public void onDataChange(DataSnapshot snapshot) { future.complete(snapshot); }
                @Override public void onCancelled(DatabaseError error) { future.completeExceptionally(error.toException()); }
            });
            DataSnapshot snapshot = future.get();
            return snapshot.exists();
        } catch (Exception e) {
            return false;
        }
    }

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

}
