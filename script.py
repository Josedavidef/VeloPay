import os
import re

models_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\model"
docs_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\document"
dtos_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\dto"

# 1. Update Models
for root, _, files in os.walk(models_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
        
        # Remove JPA annotations
        content = re.sub(r'@Entity\s*', '', content)
        content = re.sub(r'@Table\(.*?\)\s*', '', content)
        content = re.sub(r'@Id\s*', '', content)
        content = re.sub(r'@GeneratedValue.*?\)[\s]*', '', content)
        content = re.sub(r'@Column\(.*?\)\s*', '', content)
        content = re.sub(r'@Transient\s*', '', content)
        content = re.sub(r'@Lob\s*', '', content)
        content = re.sub(r'@ManyToOne.*?\)[\s]*', '', content)
        content = re.sub(r'@JoinColumn.*?\)[\s]*', '', content)
        
        # Remove javax.persistence imports
        content = re.sub(r'import javax\.persistence\..*?;\s*', '', content)
        
        # Replace Long id with String id
        content = re.sub(r'private Long id;', 'private String id;', content)
        
        # Replace ManyToOne object references with String <entity>Id
        content = re.sub(r'private User user;', 'private String userId;', content)
        content = re.sub(r'private User seller;', 'private String sellerId;', content)
        content = re.sub(r'private User buyer;', 'private String buyerId;', content)
        content = re.sub(r'private User relatedUser;', 'private String relatedUserId;', content)
        content = re.sub(r'private User requester;', 'private String requesterId;', content)
        content = re.sub(r'private User target;', 'private String targetId;', content)
        content = re.sub(r'private Product product;', 'private String productId;', content)

        # Replace LocalDateTime with String
        content = re.sub(r'import java\.time\.LocalDateTime;\s*', '', content)
        content = re.sub(r'private LocalDateTime', 'private String', content)
        content = re.sub(r'LocalDateTime\.now\(\)', 'java.time.LocalDateTime.now().toString()', content)
        
        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

# 2. Update Documents
for root, _, files in os.walk(docs_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
            
        content = re.sub(r'@Entity\s*', '', content)
        content = re.sub(r'@Table\(.*?\)\s*', '', content)
        content = re.sub(r'@Id\s*', '', content)
        content = re.sub(r'import javax\.persistence\..*?;\s*', '', content)
        
        content = re.sub(r'import java\.time\.LocalDateTime;\s*', '', content)
        content = re.sub(r'private LocalDateTime', 'private String', content)
        content = re.sub(r'LocalDateTime\.now\(\)', 'java.time.LocalDateTime.now().toString()', content)

        # Ensure ID has a default generator if not already
        if '@Builder.Default\n    private String id' not in content and 'private String id = java.util.UUID.randomUUID().toString()' not in content:
            content = re.sub(r'private String id;', '@Builder.Default\n    private String id = java.util.UUID.randomUUID().toString();', content)
            
        # Convert user ID reference to String
        content = re.sub(r'private Long userId;', 'private String userId;', content)

        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

# 3. Update DTOs (Long id to String id)
for root, _, files in os.walk(dtos_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
        content = re.sub(r'private Long id;', 'private String id;', content)
        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

print("Models, Documents, and DTOs updated successfully.")
