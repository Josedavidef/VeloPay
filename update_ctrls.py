import os
import re

ctrl_dir = r"C:\Proyectos\DW\src\main\java\com\velopay\controller"

for root, _, files in os.walk(ctrl_dir):
    for f in files:
        if not f.endswith('.java'): continue
        filepath = os.path.join(root, f)
        with open(filepath, 'r', encoding='utf-8') as file:
            content = file.read()
            
        content = re.sub(r'@PathVariable Long ([a-zA-Z0-9]+)', r'@PathVariable String \1', content)
        content = re.sub(r'public ResponseEntity<\?> approveRequest\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> approveRequest(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> rejectRequest\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> rejectRequest(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> updateProduct\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> updateProduct(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> deleteProduct\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> deleteProduct(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> purchaseProduct\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> purchaseProduct(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> claimFunds\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> claimFunds(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> requestRefund\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> requestRefund(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> confirmRefund\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> confirmRefund(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> cancelOrder\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> cancelOrder(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> rejectOrder\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> rejectOrder(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> deleteCard\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> deleteCard(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> deleteGoal\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> deleteGoal(@PathVariable("id") String id)', content)
        content = re.sub(r'public ResponseEntity<\?> contributeToGoal\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> contributeToGoal(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> withdrawFromGoal\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> withdrawFromGoal(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> respondRequest\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> respondRequest(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> handlePocketTransaction\(@PathVariable\("id"\) Long id,', 'public ResponseEntity<?> handlePocketTransaction(@PathVariable("id") String id,', content)
        content = re.sub(r'public ResponseEntity<\?> deletePocket\(@PathVariable\("id"\) Long id\)', 'public ResponseEntity<?> deletePocket(@PathVariable("id") String id)', content)

        with open(filepath, 'w', encoding='utf-8') as file:
            file.write(content)

print("Controllers updated.")
