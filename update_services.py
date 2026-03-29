import os
import re

services_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\service"

for root, _, files in os.walk(services_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
            
        # 1. Change Long parameters for IDs to String
        content = re.sub(r'\bLong\s+([a-zA-Z0-9]+Id)\b', r'String \1', content)
        content = re.sub(r'public void deleteProduct\(String email, Long productId\)', 'public void deleteProduct(String email, String productId)', content)
        content = re.sub(r'public Product getProductById\(Long id\)', 'public Product getProductById(String id)', content)
        content = re.sub(r'public Map<String, Object> handleTransaction\(String email, Long pocketId', 'public Map<String, Object> handleTransaction(String email, String pocketId', content)
        content = re.sub(r'public Map<String, Object> deletePocket\(String email, Long pocketId', 'public Map<String, Object> deletePocket(String email, String pocketId', content)
        content = re.sub(r'public void deleteGoal\(String email, Long goalId\)', 'public void deleteGoal(String email, String goalId)', content)
        content = re.sub(r'public void deleteCard\(String email, Long cardId\)', 'public void deleteCard(String email, String cardId)', content)
        content = re.sub(r'public Map<String, Object> contributeToGoal\(String email, Long goalId', 'public Map<String, Object> contributeToGoal(String email, String goalId', content)
        content = re.sub(r'public Map<String, Object> withdrawFromGoal\(String email, Long goalId', 'public Map<String, Object> withdrawFromGoal(String email, String goalId', content)

        # 2. Fix entity relations (since we replaced User user -> String userId in entities)
        # Fix getters
        content = re.sub(r'\.getUser\(\)\.getId\(\)', '.getUserId()', content)
        content = re.sub(r'\.getSeller\(\)\.getId\(\)', '.getSellerId()', content)
        content = re.sub(r'\.getBuyer\(\)\.getId\(\)', '.getBuyerId()', content)
        content = re.sub(r'\.getTarget\(\)\.getId\(\)', '.getTargetId()', content)
        content = re.sub(r'\.getRequester\(\)\.getId\(\)', '.getRequesterId()', content)
        
        # User references where objects were previously returned
        # Like product.getSeller() -> we now need to fetch the seller if we want the actual object
        # For MarketplaceService population
        content = content.replace('product.getSeller()', 'userRepository.findById(product.getSellerId()).orElse(null)')
        content = content.replace('order.getBuyer()', 'userRepository.findById(order.getBuyerId()).orElse(null)')
        content = content.replace('request.getRequester()', 'userRepository.findById(request.getRequesterId()).orElse(null)')
        content = content.replace('request.getTarget()', 'userRepository.findById(request.getTargetId()).orElse(null)')
        content = content.replace('order.getSeller()', 'userRepository.findById(order.getSellerId()).orElse(null)')
        content = content.replace('order.getProduct()', 'productRepository.findById(order.getProductId()).orElse(null)')

        # Fix builders
        content = re.sub(r'\.user\((\w+)\)', r'.userId(\1.getId())', content)
        content = re.sub(r'\.seller\((\w+)\)', r'.sellerId(\1.getId())', content)
        content = re.sub(r'\.buyer\((\w+)\)', r'.buyerId(\1.getId())', content)
        content = re.sub(r'\.requester\((\w+)\)', r'.requesterId(\1.getId())', content)
        content = re.sub(r'\.target\((\w+)\)', r'.targetId(\1.getId())', content)
        content = re.sub(r'\.product\((\w+)\)', r'.productId(\1.getId())', content)
        content = re.sub(r'\.relatedUser\((\w+)\)', r'.relatedUserId(\1 != null ? \1.getId() : null)', content)

        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

print("Services updated.")
