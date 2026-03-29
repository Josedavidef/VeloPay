document.addEventListener('DOMContentLoaded', () => {
    let user = JSON.parse(sessionStorage.getItem('user'));
    
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    
    // UI Elements
    const productsGrid = document.getElementById('productsGrid');
    const applySellerBtn = document.getElementById('applySellerBtn');
    const sellerPanelBtn = document.getElementById('sellerPanelBtn');
    const sellerStatusAlert = document.getElementById('sellerStatusAlert');
    const ordersList = document.getElementById('ordersList');
    
    // Modals
    const applySellerModal = document.getElementById('applySellerModal');
    const purchaseModal = document.getElementById('purchaseModal');
    const sellerPanelModal = document.getElementById('sellerPanelModal');
    const newProductModal = document.getElementById('newProductModal');

    // Forms
    const applySellerForm = document.getElementById('applySellerForm');
    const purchaseForm = document.getElementById('purchaseForm');
    const newProductForm = document.getElementById('newProductForm');

    // ======================== Cart System ========================
    let cart = JSON.parse(localStorage.getItem('zykrom_cart') || '[]');

    function saveCart() {
        localStorage.setItem('zykrom_cart', JSON.stringify(cart));
        updateCartBadge();
    }

    function updateCartBadge() {
        const badge = document.getElementById('cartBadge');
        const count = cart.reduce((sum, item) => sum + item.quantity, 0);
        if (count > 0) {
            badge.style.display = 'flex';
            badge.textContent = count;
        } else {
            badge.style.display = 'none';
        }
    }

    function addToCart(productId, name, price, imgSrc, stock, sellerName) {
        const existing = cart.find(i => i.productId === productId);
        if (existing) {
            if (stock !== null && existing.quantity >= stock) {
                showNotification(`Solo hay ${stock} unidades disponibles`, 'error');
                return;
            }
            existing.quantity++;
        } else {
            cart.push({ productId, name, price, imgSrc, stock, sellerName, quantity: 1 });
        }
        saveCart();
        showNotification(`${name} agregado al carrito`, 'success');
    }

    function removeFromCart(productId) {
        cart = cart.filter(i => i.productId !== productId);
        saveCart();
        renderCart();
    }

    function updateCartItemQty(productId, newQty) {
        const item = cart.find(i => i.productId === productId);
        if (!item) return;
        if (newQty < 1) { removeFromCart(productId); return; }
        if (item.stock !== null && newQty > item.stock) {
            showNotification(`Solo hay ${item.stock} unidades disponibles`, 'error');
            return;
        }
        item.quantity = newQty;
        saveCart();
        renderCart();
    }

    function renderCart() {
        const cartItems = document.getElementById('cartItems');
        const cartTotal = document.getElementById('cartTotal');
        
        if (cart.length === 0) {
            cartItems.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-muted);"><div style="font-size: 2rem; margin-bottom: 0.5rem;">🛒</div><p>Tu carrito está vacío</p></div>';
            cartTotal.textContent = '$0.00';
            return;
        }

        let total = 0;
        cartItems.innerHTML = cart.map(item => {
            const subtotal = item.price * item.quantity;
            total += subtotal;
            const imgHtml = item.imgSrc 
                ? `<img src="${item.imgSrc}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;" onerror="this.src=''; this.style.background='rgba(0,0,0,0.3)'; this.style.display='flex';">`
                : `<div style="width: 50px; height: 50px; border-radius: 8px; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">📦</div>`;
            return `
                <div style="display: flex; gap: 0.75rem; padding: 0.75rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 12px; margin-bottom: 0.5rem; align-items: center;">
                    ${imgHtml}
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.name}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">$${item.price.toFixed(2)} c/u</div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.3rem;">
                        <button onclick="updateCartItemQty(${item.productId}, ${item.quantity - 1})" style="width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.2); background: transparent; color: white; cursor: pointer; font-size: 0.8rem; display: flex; align-items: center; justify-content: center;">−</button>
                        <span style="width: 24px; text-align: center; font-size: 0.85rem;">${item.quantity}</span>
                        <button onclick="updateCartItemQty(${item.productId}, ${item.quantity + 1})" style="width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.2); background: transparent; color: white; cursor: pointer; font-size: 0.8rem; display: flex; align-items: center; justify-content: center;">+</button>
                    </div>
                    <div style="text-align: right; min-width: 60px;">
                        <div style="font-weight: 700; color: var(--grad-cyan); font-size: 0.9rem;">$${subtotal.toFixed(2)}</div>
                        <button onclick="removeFromCart(${item.productId})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 0.7rem; padding: 0;">Eliminar</button>
                    </div>
                </div>
            `;
        }).join('');
        cartTotal.textContent = `$${total.toFixed(2)}`;
    }

    window.updateCartItemQty = updateCartItemQty;
    window.removeFromCart = removeFromCart;

    function openCart() {
        renderCart();
        document.getElementById('cartOverlay').style.display = 'block';
        const sidebar = document.getElementById('cartSidebar');
        sidebar.style.display = 'flex';
    }

    window.closeCart = () => {
        document.getElementById('cartOverlay').style.display = 'none';
        document.getElementById('cartSidebar').style.display = 'none';
    };

    document.getElementById('cartBtn')?.addEventListener('click', openCart);

    window.checkoutCart = async () => {
        if (cart.length === 0) {
            showNotification('Tu carrito está vacío', 'error');
            return;
        }
        const checkoutBtn = document.getElementById('checkoutBtn');
        checkoutBtn.textContent = 'Procesando...';
        checkoutBtn.disabled = true;

        let successCount = 0;
        let errors = [];

        for (const item of cart) {
            try {
                const res = await fetch(`/api/marketplace/purchase/${item.productId}`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quantity: item.quantity })
                });
                if (res.ok) {
                    successCount++;
                } else {
                    const err = await res.json().catch(() => ({}));
                    errors.push(`${item.name}: ${err.error || 'Error'}`);
                }
            } catch (e) {
                errors.push(`${item.name}: Error de conexión`);
            }
        }

        if (successCount > 0) {
            showNotification(`${successCount} compra(s) realizadas. Fondos en Escrow.`, 'success');
            // Remove successful items from cart
            if (errors.length === 0) {
                cart = [];
            }
            saveCart();
            renderCart();
            await fetchMyOrders();
            await fetchProducts();
        }
        if (errors.length > 0) {
            showNotification(errors.join(' | '), 'error');
        }

        checkoutBtn.textContent = 'Pagar Todo';
        checkoutBtn.disabled = false;
        if (errors.length === 0) window.closeCart();
    };

    updateCartBadge();

    // ======================== Utilities ========================

    function showNotification(message, type = 'info') {
        const notif = document.createElement('div');
        notif.style.cssText = `
            position: fixed; bottom: 2rem; right: 2rem; z-index: 9999;
            background: ${type === 'success' ? '#166534' : (type === 'error' ? '#991b1b' : '#374151')}; 
            color: white; padding: 1rem 1.5rem; border-radius: 12px; font-weight: 500;
            animation: slideIn 0.3s ease; font-family: 'Space Grotesk', sans-serif; max-width: 400px;
        `;
        notif.textContent = message;
        document.body.appendChild(notif);
        setTimeout(() => {
            notif.style.opacity = '0';
            notif.style.transition = 'opacity 0.3s';
            setTimeout(() => notif.remove(), 300);
        }, 4000);
    }

    // Modal helpers
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.getAttribute('data-modal');
            const m = document.getElementById(modalId);
            m.classList.remove('active');
            setTimeout(() => m.classList.add('hidden'), 300);
        });
    });

    const openModal = (id) => {
        const m = document.getElementById(id);
        m.classList.remove('hidden');
        setTimeout(() => m.classList.add('active'), 10);
    };

    // Custom Modal Promises
    window.customConfirm = function(message) {
        return new Promise((resolve) => {
            const m = document.getElementById('customConfirmModal');
            document.getElementById('confirmMessage').textContent = message;
            
            const acceptBtn = document.getElementById('confirmAcceptBtn');
            const cancelBtn = document.getElementById('confirmCancelBtn');
            
            const cleanup = () => {
                m.classList.remove('active');
                setTimeout(() => m.classList.add('hidden'), 300);
            };
            
            acceptBtn.onclick = () => { cleanup(); resolve(true); };
            cancelBtn.onclick = () => { cleanup(); resolve(false); };
            
            m.classList.remove('hidden');
            setTimeout(() => m.classList.add('active'), 10);
        });
    };

    window.customPrompt = function(message, type = 'text') {
        return new Promise((resolve) => {
            const m = document.getElementById('customPromptModal');
            document.getElementById('promptMessage').textContent = message;
            const input = document.getElementById('promptInput');
            input.type = type;
            input.value = '';
            
            const acceptBtn = document.getElementById('promptAcceptBtn');
            const cancelBtn = document.getElementById('promptCancelBtn');
            const handleEnter = (e) => {
                if (e.key === 'Enter') {
                    input.removeEventListener('keydown', handleEnter);
                    cleanup();
                    resolve(input.value);
                }
            };
            
            const cleanup = () => {
                input.removeEventListener('keydown', handleEnter);
                m.classList.remove('active');
                setTimeout(() => m.classList.add('hidden'), 300);
            };
            
            acceptBtn.onclick = () => { cleanup(); resolve(input.value); };
            cancelBtn.onclick = () => { cleanup(); resolve(null); };
            input.addEventListener('keydown', handleEnter);
            
            m.classList.remove('hidden');
            setTimeout(() => {
                m.classList.add('active');
                input.focus();
            }, 10);
        });
    };

    // Logout handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            sessionStorage.clear();
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'index.html';
        });
    }

    // ======================== Initialization ========================

    async function init() {
        await checkSellerStatus();
        await fetchProducts();
        await fetchMyOrders();
        
        if (new URLSearchParams(window.location.search).get('openPanel') === 'true' && user.sellerApproved) {
            sellerPanelBtn.click();
        }
    }

    // ======================== Seller Status ========================

    async function checkSellerStatus() {
        try {
            const reqsResp = await fetch('/api/marketplace/my-requests', { headers: { 'Authorization': `Bearer ${token}` } });
            if (reqsResp.ok) {
                const myReqs = await reqsResp.json();
                const hasApproved = myReqs.some(r => r.status === 'approved');
                const hasPending = myReqs.some(r => r.status === 'pending');
                
                if (hasApproved) {
                    user.sellerApproved = true;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    localStorage.setItem('user', JSON.stringify(user)); 
                    
                    applySellerBtn.style.display = 'none';
                    sellerPanelBtn.style.display = 'block';
                    sellerPanelBtn.addEventListener('click', () => openModal('sellerPanelModal'));
                    
                    const mn = document.getElementById('miNegocioNavItem');
                    if(mn) { mn.classList.remove('hidden'); mn.style.display = ''; }
                } else if (hasPending) {
                    user.sellerApproved = false;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    applySellerBtn.disabled = true;
                    applySellerBtn.textContent = 'Solicitud en Revisión';
                    applySellerBtn.style.display = 'block';
                    sellerPanelBtn.style.display = 'none';
                } else {
                    user.sellerApproved = false;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    applySellerBtn.style.display = 'block';
                    applySellerBtn.addEventListener('click', () => openModal('applySellerModal'));
                    sellerPanelBtn.style.display = 'none';
                }
            }
        } catch (e) { 
            console.error(e);
            if (user.sellerApproved) {
                applySellerBtn.style.display = 'none';
                sellerPanelBtn.style.display = 'block';
                sellerPanelBtn.addEventListener('click', () => openModal('sellerPanelModal'));
            } else {
                applySellerBtn.style.display = 'block';
                applySellerBtn.addEventListener('click', () => openModal('applySellerModal'));
                sellerPanelBtn.style.display = 'none';
            }
        }
    }

    // ======================== Apply Seller ========================

    applySellerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('businessName').value;
        const cat = document.getElementById('businessCategory').value;
        const desc = document.getElementById('businessDesc').value;
        
        try {
            const res = await fetch('/api/marketplace/business-request', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ businessName: name, businessCategory: cat, businessDescription: desc })
            });
            if (res.ok) {
                showNotification('Solicitud enviada para revisión por Admin', 'success');
                applySellerForm.reset();
                document.getElementById('applySellerModal').querySelector('.close-btn').click();
                applySellerBtn.disabled = true;
                applySellerBtn.textContent = 'Solicitud en Revisión';
            } else {
                const errData = await res.json().catch(() => null);
                const errMsg = errData && errData.error ? errData.error : 'Error al enviar solicitud';
                showNotification(errMsg, 'error');
            }
        } catch (e) { console.error(e); }
    });

    // ======================== Products ========================

    async function fetchProducts() {
        try {
            const res = await fetch('/api/marketplace/products');
            const products = await res.json();
            
            if (products.length === 0) {
                productsGrid.innerHTML = `
                    <div style="grid-column: 1/-1; text-align: center; padding: 3rem; background: rgba(255,255,255,0.02); border-radius: 16px;">
                        <div style="font-size: 3rem; margin-bottom: 1rem;">🏷️</div>
                        <h3 style="margin-bottom: 0.5rem;">Aún no hay productos</h3>
                        <p style="color: var(--text-secondary);">El marketplace está recién inaugurado.</p>
                    </div>
                `;
                return;
            }
            
            productsGrid.innerHTML = '';
            products.forEach(p => {
                const imgSrc = p.imageUrl ? p.imageUrl : (p.id ? `/api/marketplace/product-image/${p.id}` : null);
                const imgStr = imgSrc 
                    ? `<img src="${imgSrc}" alt="${p.name}" class="product-image" onerror="this.src=''; this.className='product-image no-img-fallback';">` 
                    : `<div class="product-image">📦</div>`;
                
                const stockText = p.stock != null 
                    ? (p.stock > 0 ? `${p.stock} disponibles` : 'Agotado') 
                    : 'Ilimitado';
                const stockColor = p.stock != null && p.stock <= 0 ? '#ef4444' : '#10b981';
                const isOutOfStock = p.stock != null && p.stock <= 0;

                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    ${imgStr}
                    <div class="seller-badge">✓ ${p.sellerName || 'Vendedor Verificado'}</div>
                    <h3 style="margin: 0 0 0.5rem 0; font-size: 1.1rem;">${p.name}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 0.5rem; flex: 1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${p.description}</p>
                    <div style="font-size: 0.75rem; color: ${stockColor}; margin-bottom: 0.5rem; font-weight: 500;">${stockText}</div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
                        <span style="font-size: 1.25rem; font-weight: 700; color: var(--accent-color);">$${p.price.toFixed(2)}</span>
                        <div style="display: flex; gap: 0.4rem;">
                            <button class="btn btn-primary btn-sm" ${isOutOfStock ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''} onclick="event.stopPropagation(); addToCartFromGrid(${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${(imgSrc || '').replace(/'/g, "\\'")}', ${p.stock}, '${(p.sellerName || 'Vendedor').replace(/'/g, "\\'")}')">🛒 Agregar</button>
                        </div>
                    </div>
                `;
                productsGrid.appendChild(card);
            });
        } catch (e) {
            console.error(e);
            productsGrid.innerHTML = '<p>Error al cargar productos.</p>';
        }
    }

    window.addToCartFromGrid = (id, name, price, imgSrc, stock, sellerName) => {
        addToCart(id, name, price, imgSrc, stock === 0 ? null : stock, sellerName);
    };

    // ======================== Purchase Flow ========================

    window.openPurchaseModal = (id, title, price, seller, stock) => {
        document.getElementById('purchaseProductId').value = id;
        document.getElementById('purchaseProductPrice').value = price;
        document.getElementById('purchaseQty').value = 1;
        document.getElementById('purchaseProductInfo').innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <h4 style="margin:0;">${title}</h4>
                <span style="font-weight: bold; color: var(--accent-color);">$${price.toFixed(2)}</span>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.85rem; margin:0;">Vendedor: ${seller}</p>
        `;
        const stockInfo = document.getElementById('purchaseStockInfo');
        if (stock != null) {
            stockInfo.textContent = `(${stock} disponibles)`;
            document.getElementById('purchaseQty').max = stock;
        } else {
            stockInfo.textContent = '(Ilimitado)';
            document.getElementById('purchaseQty').removeAttribute('max');
        }
        updatePurchaseTotal();
        document.getElementById('purchaseBtn').textContent = `Pagar $${price.toFixed(2)}`;
        openModal('purchaseModal');
    };

    function updatePurchaseTotal() {
        const price = parseFloat(document.getElementById('purchaseProductPrice').value) || 0;
        const qty = parseInt(document.getElementById('purchaseQty').value) || 1;
        const total = price * qty;
        document.getElementById('purchaseBtn').textContent = `Pagar $${total.toFixed(2)}`;
    }

    document.getElementById('qtyMinus')?.addEventListener('click', () => {
        const qtyInput = document.getElementById('purchaseQty');
        const val = parseInt(qtyInput.value) || 1;
        if (val > 1) { qtyInput.value = val - 1; updatePurchaseTotal(); }
    });

    document.getElementById('qtyPlus')?.addEventListener('click', () => {
        const qtyInput = document.getElementById('purchaseQty');
        const val = parseInt(qtyInput.value) || 1;
        const max = parseInt(qtyInput.max) || 9999;
        if (val < max) { qtyInput.value = val + 1; updatePurchaseTotal(); }
    });

    document.getElementById('purchaseQty')?.addEventListener('input', updatePurchaseTotal);

    purchaseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('purchaseProductId').value;
        const qty = parseInt(document.getElementById('purchaseQty').value) || 1;
        const btn = document.getElementById('purchaseBtn');
        const origText = btn.textContent;
        btn.textContent = "Procesando...";
        btn.disabled = true;

        try {
            const res = await fetch(`/api/marketplace/purchase/${id}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: qty })
            });
            if (res.ok) {
                showNotification('Compra realizada. Fondos en Escrow.', 'success');
                document.getElementById('purchaseModal').querySelector('.close-btn').click();
                
                const orderData = await res.json();
                user.balance -= orderData.amount;
                sessionStorage.setItem('user', JSON.stringify(user));
                
                await fetchMyOrders();
                await fetchProducts();
            } else {
                const errorData = await res.json();
                showNotification(errorData.error || 'Error al procesar compra', 'error');
            }
        } catch (e) { console.error(e); } finally {
            btn.textContent = origText;
            btn.disabled = false;
        }
    });

    // ======================== My Orders (Purchases) ========================

    async function fetchMyOrders() {
        try {
            const res = await fetch('/api/marketplace/my-purchases', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const orders = await res.json();
            
            if (orders.length === 0) {
                ordersList.innerHTML = '<div class="transaction-empty">No tienes compras activas</div>';
                return;
            }
            
            ordersList.innerHTML = '';
            orders.forEach(o => {
                const item = document.createElement('div');
                item.className = 'transaction-item';
                
                let statusBadge = '';
                let actionBtn = '';
                
                if (o.status === 'held') {
                    statusBadge = `<span class="badge" style="background: rgba(250, 204, 21, 0.15); color: #facc15;">🟡 Escrow (Protegido)</span>
                                   <div style="font-size: 0.85rem; margin-top: 6px; color: var(--grad-cyan); font-weight: bold; background: rgba(0,255,255,0.05); padding: 4px 8px; border-radius: 4px; display:inline-block;">Dile al vendedor este PIN: ${o.confirmationPin || 'N/A'}</div>`;
                    actionBtn = `<button class="btn btn-primary btn-sm" onclick="mpCancelOrder(${o.id})" style="background:var(--danger, #ef4444); color:#fff; border:none; margin-top:8px;">Cancelar Pedido</button>`;
                } else if (o.status === 'released') {
                    statusBadge = `<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">🟢 Completado</span>`;
                } else if (o.status === 'refunded') {
                    statusBadge = `<span class="badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">🔴 Reembolsado</span>`;
                } else if (o.status === 'cancelled') {
                    statusBadge = `<span class="badge" style="background: rgba(156, 163, 175, 0.15); color: #9ca3af;">⚪ Cancelado por ti</span>`;
                } else if (o.status === 'rejected') {
                    statusBadge = `<span class="badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">🔴 Rechazado por el vendedor</span>`;
                    if (o.rejectionReason) statusBadge += `<div style="font-size:0.75rem; color:#ef4444; margin-top:4px;">Motivo: ${o.rejectionReason}</div>`;
                }

                const qtyText = o.quantity > 1 ? ` (x${o.quantity})` : '';
                
                item.innerHTML = `
                    <div class="transaction-icon" style="background: rgba(255,255,255,0.05); font-size: 1.2rem;">🛒</div>
                    <div class="transaction-details" style="flex:1;">
                        <p class="transaction-name">${o.productName}${qtyText}</p>
                        <p class="transaction-date">Orden #${o.id} • Vendedor: ${o.sellerName}</p>
                    </div>
                    <div class="transaction-amount-container" style="text-align: right;">
                        <p class="transaction-amount" style="color: white;">$${o.amount.toFixed(2)}</p>
                        <div style="margin-top: 0.3rem;">${statusBadge}</div>
                        ${actionBtn ? `<div style="margin-top: 0.5rem;">${actionBtn}</div>` : ''}
                    </div>
                `;
                ordersList.appendChild(item);
            });
        } catch (e) {
            console.error(e);
        }
    }

    // Global action for Cancel Order
    window.mpCancelOrder = async (oid) => {
        const confirmed = await window.customConfirm('¿Seguro que deseas cancelar este pedido? Los fondos regresarán a tu cuenta.');
        if (!confirmed) return;
        try {
            const cancelRes = await fetch(`/api/marketplace/orders/${oid}/cancel`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (cancelRes.ok) {
                showNotification('Pedido cancelado', 'success');
                const orderData = await cancelRes.json();
                user.balance += orderData.amount;
                sessionStorage.setItem('user', JSON.stringify(user));
                fetchMyOrders();
                fetchProducts();
                // Update header if applicable
                const balEl = document.getElementById('userBalance');
                if (balEl) balEl.textContent = '$' + user.balance.toFixed(2);
            } else {
                const err = await cancelRes.json();
                showNotification(err.error || 'Error al cancelar', 'error');
            }
        } catch(err) {
            console.error(err);
        }
    };

    // ======================== Seller Panel ========================

    sellerPanelBtn?.addEventListener('click', async () => {
        openModal('sellerPanelModal');
        await fetchSellerPanelData();
    });

    // Image mode toggle for seller product form (marketplace page)
    let imageMode2 = 'url';
    let uploadedImageData2 = null;

    document.getElementById('imgModeUrl2')?.addEventListener('click', () => {
        imageMode2 = 'url';
        document.getElementById('imgModeUrl2').className = 'btn btn-primary btn-sm';
        document.getElementById('imgModeUpload2').className = 'btn btn-outline btn-sm';
        document.getElementById('imgModeUpload2').style.cssText = 'flex:1; border-color: rgba(255,255,255,0.2); color: #fff;';
        document.getElementById('imgModeUrl2').style.cssText = 'flex:1;';
        document.getElementById('imgUrlSection2').style.display = 'block';
        document.getElementById('imgUploadSection2').style.display = 'none';
    });

    document.getElementById('imgModeUpload2')?.addEventListener('click', () => {
        imageMode2 = 'upload';
        document.getElementById('imgModeUpload2').className = 'btn btn-primary btn-sm';
        document.getElementById('imgModeUrl2').className = 'btn btn-outline btn-sm';
        document.getElementById('imgModeUrl2').style.cssText = 'flex:1; border-color: rgba(255,255,255,0.2); color: #fff;';
        document.getElementById('imgModeUpload2').style.cssText = 'flex:1;';
        document.getElementById('imgUrlSection2').style.display = 'none';
        document.getElementById('imgUploadSection2').style.display = 'block';
    });

    document.getElementById('prodImageFile2')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showNotification('La imagen no puede superar 5 MB', 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
            uploadedImageData2 = ev.target.result;
            document.getElementById('imgPreviewImg2').src = uploadedImageData2;
            document.getElementById('imgPreview2').style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    document.getElementById('newProductBtn')?.addEventListener('click', () => {
        openModal('newProductModal');
    });

    newProductForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const product = {
            name: document.getElementById('prodName').value,
            price: document.getElementById('prodPrice').value,
            description: document.getElementById('prodDesc').value
        };

        // Stock
        const stockVal = document.getElementById('prodStock')?.value;
        if (stockVal) product.stock = parseInt(stockVal);

        // Image
        if (imageMode2 === 'url') {
            product.imageUrl = document.getElementById('prodImage').value || null;
        } else if (uploadedImageData2) {
            product.imageData = uploadedImageData2;
        }
        
        try {
            const res = await fetch('/api/marketplace/products', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(product)
            });
            if (res.ok) {
                showNotification('Producto publicado', 'success');
                newProductForm.reset();
                uploadedImageData2 = null;
                if (document.getElementById('imgPreview2')) document.getElementById('imgPreview2').style.display = 'none';
                document.getElementById('newProductModal').querySelector('.close-btn').click();
                await fetchSellerPanelData();
                await fetchProducts();
            } else {
                showNotification('Error', 'error');
            }
        } catch (e) { console.error(e); }
    });

    async function fetchSellerPanelData() {
        try {
            const [prodRes, ordersRes] = await Promise.all([
                fetch('/api/marketplace/my-products', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/marketplace/seller-orders', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            const myProdList = document.getElementById('myProductsList');
            if (prodRes.ok) {
                const prods = await prodRes.json();
                if (prods.length === 0) myProdList.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.9rem;">No tienes productos publicados.</p>';
                else {
                    myProdList.innerHTML = prods.map(p => {
                        const stockText = p.stock != null ? `Stock: ${p.stock}` : 'Ilimitado';
                        return `
                        <div style="background: rgba(255,255,255,0.05); padding: 0.8rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                            <div><strong>${p.name}</strong> <span style="color:var(--text-secondary); font-size:0.8rem; margin-left: 0.5rem;">$${p.price.toFixed(2)}</span></div>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <span style="font-size:0.75rem; background: rgba(0,0,0,0.3); padding: 2px 8px; border-radius:4px;">${stockText}</span>
                                <button onclick="mpDeleteProduct(${p.id})" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:1rem;padding:0;" title="Eliminar">🗑️</button>
                            </div>
                        </div>
                    `;
                    }).join('');
                }
            }
            
            const mySalesList = document.getElementById('mySalesList');
            if (ordersRes.ok) {
                const orders = await ordersRes.json();
                if (orders.length === 0) mySalesList.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.9rem;">No hay ventas pendientes.</p>';
                else {
                    mySalesList.innerHTML = orders.map(o => {
                        const qtyText = o.quantity > 1 ? ` (x${o.quantity})` : '';
                        return `
                        <div style="background: rgba(255,255,255,0.05); padding: 0.8rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <strong>Orden #${o.id}</strong> - ${o.productName}${qtyText}
                                <div style="font-size: 0.8rem; color: var(--text-secondary);">Monto protegido: $${(o.amount - o.commission).toFixed(2)} (-2% tarifa Escrow)</div>
                            </div>
                            <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; justify-content:flex-end; margin-top:8px;">
                                ${o.status === 'held' ? '<span class="badge" style="background: rgba(250, 204, 21, 0.15); color: #facc15;">🟡 Escrow Pending</span>' : 
                                  o.status === 'released' ? '<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">🟢 Liberado</span>' : 
                                  o.status === 'cancelled' ? `<span class="badge" style="background: rgba(156, 163, 175, 0.15); color: #9ca3af;">⚪ Cancelado por el comprador</span>` :
                                  o.status === 'rejected' ? `<span class="badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">🔴 Rechazado por ti</span>` :
                                  '<span class="badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444;">🔴 Reembolsado</span>'}
                                ${o.status === 'held' ? `<button onclick="mpRejectOrder(${o.id})" style="background:rgba(239, 68, 68, 0.1);color:#ef4444;border:1px solid #ef4444;padding:4px 8px;border-radius:4px;font-size:0.75rem;cursor:pointer;">Rechazar</button>` : ''}
                                ${o.status === 'held' ? `<button onclick="mpClaimEscrow(${o.id})" style="background:var(--grad-cyan);color:#fff;border:none;padding:4px 8px;border-radius:4px;font-size:0.75rem;cursor:pointer;">Cobrar</button>` : ''}
                            </div>
                        </div>`;
                    }).join('');
                }
            }

            // No longer using internal querySelector listeners, transferred to global 'window' functions!
        } catch (e) {}
    }

    window.mpDeleteProduct = async (pid) => {
        const confirmed = await window.customConfirm('¿Estás seguro de que deseas eliminar este producto?');
        if (!confirmed) return;
        try {
            const deleteRes = await fetch(`/api/marketplace/products/${pid}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (deleteRes.ok) {
                showNotification('Producto eliminado', 'success');
                if (typeof fetchSellerPanelData === 'function') fetchSellerPanelData();
                fetchProducts();
            } else {
                showNotification('Error al eliminar', 'error');
            }
        } catch (err) {}
    };

    window.mpClaimEscrow = async (oid) => {
        const pin = await window.customPrompt('Ingresa el PIN de 6 dígitos que te proporcionó el comprador al recibir el producto:');
        if (!pin) return;
        try {
            const claimRes = await fetch(`/api/marketplace/orders/${oid}/claim`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ pin })
            });
            if (claimRes.ok) {
                showNotification('Fondos reclamados exitosamente!', 'success');
                const orderData = await claimRes.json();
                user.balance += (orderData.amount - orderData.commission);
                sessionStorage.setItem('user', JSON.stringify(user));
                const balEl = document.getElementById('userBalance');
                if (balEl) balEl.textContent = '$' + user.balance.toFixed(2);
                if (typeof fetchSellerPanelData === 'function') fetchSellerPanelData();
            } else {
                const err = await claimRes.json();
                showNotification(err.error || 'PIN incorrecto', 'error');
            }
        } catch(err) {}
    };

    window.mpRejectOrder = async (oid) => {
        const reason = await window.customPrompt('Explica brevemente al comprador por qué rechazas/cancelas su pedido:');
        if (!reason || reason.trim() === '') return;
        try {
            const rejectRes = await fetch(`/api/marketplace/orders/${oid}/reject`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason })
            });
            if (rejectRes.ok) {
                showNotification('Pedido rechazado', 'success');
                if (typeof fetchSellerPanelData === 'function') fetchSellerPanelData();
                fetchProducts();
            } else {
                const err = await rejectRes.json();
                showNotification(err.error || 'Error al rechazar', 'error');
            }
        } catch(err) {}
    };

    init();
});
