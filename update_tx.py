import os
import re

services_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\service"

for root, _, files in os.walk(services_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
            
        content = re.sub(r'import org\.springframework\.transaction\.annotation\.Transactional;\s*', '', content)
        content = re.sub(r'@Transactional\s*', '', content)

        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

print("Transactional tags removed.")
