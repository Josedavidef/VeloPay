document.addEventListener('DOMContentLoaded', () => {
    let user = JSON.parse(sessionStorage.getItem('user'));
    
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    const token = sessionStorage.getItem('token') || localStorage.getItem('token');

    // UI Sections
    const notApprovedState = document.getElementById('notApprovedState');
    const approvedState = document.getElementById('approvedState');
    const businessTitle = document.getElementById('businessTitle');
    const businessSubtitle = document.getElementById('businessSubtitle');
    const applyBtn = document.getElementById('applyBtn');
    const pendingBtn = document.getElementById('pendingBtn');

    // Stats
    const totalProductsEl = document.getElementById('totalProducts');
    const activeOrdersEl = document.getElementById('activeOrders');
    const totalRevenueEl = document.getElementById('totalRevenue');

    // Lists
    const myProductsGrid = document.getElementById('myProductsGrid');
    const salesList = document.getElementById('salesList');

    // Modals
    const applySellerModal = document.getElementById('applySellerModal');
    const newProductModal = document.getElementById('newProductModal');

    // Forms
    const applySellerForm = document.getElementById('applySellerForm');
    const newProductForm = document.getElementById('newProductForm');

    // Logout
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

    // Notification helper
    function showNotification(message, type = 'info') {
        const notif = document.createElement('div');
        notif.style.cssText = `
            position: fixed; bottom: 2rem; right: 2rem; z-index: 9999;
            background: ${type === 'success' ? '#166534' : (type === 'error' ? '#991b1b' : '#374151')}; 
            color: white; padding: 0.8rem 1.2rem; border-radius: 10px; font-weight: 500;
            animation: slideIn 0.3s ease; font-family: 'Space Grotesk', sans-serif; font-size: 0.85rem;
        `;
        notif.textContent = message;
        document.body.appendChild(notif);
        setTimeout(() => {
            notif.style.opacity = '0';
            notif.style.transition = 'opacity 0.3s';
            setTimeout(() => notif.remove(), 300);
        }, 3000);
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

    // Initialize
    async function init() {
        try {
            const reqsResp = await fetch('/api/marketplace/my-requests', { headers: { 'Authorization': `Bearer ${token}` } });
            if (reqsResp.ok) {
                const myReqs = await reqsResp.json();
                const approvedReq = myReqs.find(r => r.status === 'approved');
                const hasPending = myReqs.some(r => r.status === 'pending');

                if (approvedReq) {
                    // Approved seller
                    user.sellerApproved = true;
                    sessionStorage.setItem('user', JSON.stringify(user));

                    businessTitle.textContent = approvedReq.businessName || 'Mi Negocio';
                    businessSubtitle.textContent = approvedReq.businessCategory ? `${approvedReq.businessCategory} — Vendedor Verificado ✓` : 'Vendedor Verificado ✓';

                    notApprovedState.style.display = 'none';
                    approvedState.style.display = 'block';

                    await loadSellerData();
                } else if (hasPending) {
                    notApprovedState.style.display = 'block';
                    approvedState.style.display = 'none';
                    applyBtn.style.display = 'none';
                    pendingBtn.style.display = 'inline-flex';
                    businessSubtitle.textContent = 'Tu solicitud está en revisión';
                } else {
                    notApprovedState.style.display = 'block';
                    approvedState.style.display = 'none';
                    applyBtn.style.display = 'inline-flex';
                    pendingBtn.style.display = 'none';
                }
            }
        } catch (e) {
            console.error(e);
            notApprovedState.style.display = 'block';
            applyBtn.style.display = 'inline-flex';
        }
    }

    // Load seller products and orders
    async function loadSellerData() {
        try {
            const [prodRes, ordersRes] = await Promise.all([
                fetch('/api/marketplace/my-products', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/marketplace/seller-orders', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);

            // Products
            if (prodRes.ok) {
                const prods = await prodRes.json();
                totalProductsEl.textContent = prods.length;

                if (prods.length === 0) {
                    myProductsGrid.innerHTML = `
                        <div class="empty-state" style="grid-column: 1/-1;">
                            <div class="empty-icon">📦</div>
                            <p>No tienes productos publicados</p>
                        </div>`;
                } else {
                    myProductsGrid.innerHTML = '';
                    prods.forEach(p => {
                        const imgSrc = p.imageUrl
                            ? p.imageUrl
                            : (p.id ? `/api/marketplace/product-image/${p.id}` : null);
                        const imgStr = imgSrc
                            ? `<img src="${imgSrc}" alt="${p.name}" class="product-image" onerror="this.src=''; this.className='product-image';">`
                            : `<div class="product-image">📦</div>`;

                        const stockText = p.stock != null ? `${p.stock} uds` : '∞';

                        const card = document.createElement('div');
                        card.className = 'product-card';
                        card.innerHTML = `
                            ${imgStr}
                            <h4 style="font-size: 0.95rem; margin-bottom: 0.25rem;">${p.name}</h4>
                            <p style="color: var(--text-muted); font-size: 0.8rem; margin-bottom: 0.5rem; flex: 1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${p.description || ''}</p>
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <span style="font-weight: 700; color: var(--grad-cyan);">$${p.price.toFixed(2)}</span>
                                <div style="display:flex; gap: 8px; align-items: center;">
                                    <span style="font-size: 0.7rem; background: rgba(16,185,129,0.15); color: #10b981; padding: 2px 8px; border-radius: 20px;">Stock: ${stockText}</span>
                                    <button class="delete-product-btn" data-id="${p.id}" title="Eliminar Producto" style="background:none; border:none; color: var(--danger, #ef4444); cursor:pointer; font-size: 1.1rem; padding: 0;">🗑️</button>
                                </div>
                            </div>
                        `;
                        myProductsGrid.appendChild(card);
                    });
                    
                    document.querySelectorAll('.delete-product-btn').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const pid = e.currentTarget.dataset.id;
                            const confirmed = await window.customConfirm('¿Estás seguro de que deseas eliminar este producto?');
                            if (!confirmed) return;
                            try {
                                const deleteRes = await fetch(`/api/marketplace/products/${pid}`, {
                                    method: 'DELETE',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                });
                                if (deleteRes.ok) {
                                    showNotification('Producto eliminado', 'success');
                                    loadSellerData();
                                } else {
                                    showNotification('Error al eliminar', 'error');
                                }
                            } catch (err) {
                                console.error('Error deleting product', err);
                            }
                        });
                    });
                }
            }

            // Orders (Sales)
            if (ordersRes.ok) {
                const orders = await ordersRes.json();
                const heldOrders = orders.filter(o => o.status === 'held');
                const releasedOrders = orders.filter(o => o.status === 'released');
                activeOrdersEl.textContent = heldOrders.length;

                const totalRev = releasedOrders.reduce((sum, o) => sum + (o.amount - (o.commission || 0)), 0);
                totalRevenueEl.textContent = `$${totalRev.toFixed(0)}`;

                if (orders.length === 0) {
                    salesList.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-icon">🛒</div>
                            <p>No tienes ventas pendientes</p>
                        </div>`;
                } else {
                    salesList.innerHTML = '';
                    orders.forEach(o => {
                        let statusClass = '';
                        let statusText = '';
                        let statusIcon = '';

                        if (o.status === 'held') {
                            statusClass = 'status-held';
                            statusText = 'Escrow Pending';
                            statusIcon = '🟡';
                        } else if (o.status === 'released') {
                            statusClass = 'status-released';
                            statusText = 'Liberado';
                            statusIcon = '🟢';
                        } else if (o.status === 'cancelled') {
                            statusClass = 'status-refunded';
                            statusText = 'Cancelado por el comprador';
                            statusIcon = '⚪';
                        } else if (o.status === 'rejected') {
                            statusClass = 'status-refunded';
                            statusText = 'Rechazado por ti';
                            statusIcon = '🔴';
                        } else {
                            statusClass = 'status-refunded';
                            statusText = 'Reembolsado';
                            statusIcon = '🔴';
                        }

                        const item = document.createElement('div');
                        item.className = 'order-item';
                        item.innerHTML = `
                            <div>
                                <strong style="font-size: 0.9rem;">Orden #${o.id}</strong> 
                                <span style="color: var(--text-muted); font-size: 0.8rem;">— ${o.productName}</span>
                                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">
                                    Monto: $${o.amount.toFixed(2)} (Comisión: $${(o.commission || 0).toFixed(2)})
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap: 10px; flex-wrap:wrap; justify-content:flex-end;">
                                <span class="${statusClass}" style="font-size: 0.8rem; font-weight: 600;">
                                    ${statusIcon} ${statusText}
                                </span>
                                ${o.status === 'held' ? `<button onclick="mnRejectOrder(${o.id})" class="pin-btn" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border:1px solid #ef4444; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; cursor:pointer;">Rechazar</button>` : ''}
                                ${o.status === 'held' ? `<button onclick="mnClaimEscrow(${o.id})" class="pin-btn" style="background: var(--grad-cyan); color: #fff; border:none; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; cursor:pointer;">Reclamar Fondos</button>` : ''}
                            </div>
                        `;
                        salesList.appendChild(item);
                    });

                    // Listeners moved to global window scope and inline onclick HTML attributes
                }
            }
        } catch (e) {
            console.error('Error loading seller data:', e);
        }
    }

    // Apply as Seller
    applyBtn?.addEventListener('click', () => openModal('applySellerModal'));

    applySellerForm?.addEventListener('submit', async (e) => {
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
                showNotification('Solicitud enviada para revisión', 'success');
                applySellerForm.reset();
                document.querySelector('[data-modal="applySellerModal"]').click();
                applyBtn.style.display = 'none';
                pendingBtn.style.display = 'inline-flex';
                businessSubtitle.textContent = 'Tu solicitud está en revisión';
            } else {
                const errData = await res.json().catch(() => null);
                showNotification(errData?.error || 'Error al enviar', 'error');
            }
        } catch (e) { console.error(e); }
    });

    // New Product — image mode toggle
    let imageMode = 'url'; // 'url' or 'upload'
    let uploadedImageData = null;

    const imgModeUrl = document.getElementById('imgModeUrl');
    const imgModeUpload = document.getElementById('imgModeUpload');
    const imgUrlSection = document.getElementById('imgUrlSection');
    const imgUploadSection = document.getElementById('imgUploadSection');
    const imgPreview = document.getElementById('imgPreview');
    const imgPreviewImg = document.getElementById('imgPreviewImg');
    const prodImageFile = document.getElementById('prodImageFile');

    imgModeUrl?.addEventListener('click', () => {
        imageMode = 'url';
        imgModeUrl.className = 'btn btn-primary btn-sm';
        imgModeUpload.className = 'btn btn-outline btn-sm';
        imgModeUpload.style.cssText = 'flex:1; border-color: rgba(255,255,255,0.2); color: #fff;';
        imgModeUrl.style.cssText = 'flex:1;';
        imgUrlSection.style.display = 'block';
        imgUploadSection.style.display = 'none';
    });

    imgModeUpload?.addEventListener('click', () => {
        imageMode = 'upload';
        imgModeUpload.className = 'btn btn-primary btn-sm';
        imgModeUrl.className = 'btn btn-outline btn-sm';
        imgModeUrl.style.cssText = 'flex:1; border-color: rgba(255,255,255,0.2); color: #fff;';
        imgModeUpload.style.cssText = 'flex:1;';
        imgUrlSection.style.display = 'none';
        imgUploadSection.style.display = 'block';
    });

    prodImageFile?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showNotification('La imagen no puede superar 5 MB', 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
            uploadedImageData = ev.target.result; // data:image/...;base64,...
            imgPreviewImg.src = uploadedImageData;
            imgPreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    document.getElementById('newProductBtn')?.addEventListener('click', () => openModal('newProductModal'));

    newProductForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const product = {
            name: document.getElementById('prodName').value,
            price: document.getElementById('prodPrice').value,
            description: document.getElementById('prodDesc').value
        };

        // Stock
        const stockVal = document.getElementById('prodStock').value;
        if (stockVal) product.stock = parseInt(stockVal);

        // Image
        if (imageMode === 'url') {
            product.imageUrl = document.getElementById('prodImage').value || null;
        } else if (uploadedImageData) {
            product.imageData = uploadedImageData;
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
                uploadedImageData = null;
                imgPreview.style.display = 'none';
                document.querySelector('[data-modal="newProductModal"]').click();
                await loadSellerData();
            } else {
                showNotification('Error al publicar', 'error');
            }
        } catch (e) { console.error(e); }
    });

    // Global Action Functions
    window.mnDeleteProduct = async (pid) => {
        const confirmed = await window.customConfirm('¿Estás seguro de que deseas eliminar este producto?');
        if (!confirmed) return;
        try {
            const deleteRes = await fetch(`/api/marketplace/products/${pid}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (deleteRes.ok) {
                showNotification('Producto eliminado', 'success');
                if (typeof loadSellerData === 'function') loadSellerData();
            } else {
                showNotification('Error al eliminar', 'error');
            }
        } catch (err) {}
    };

    window.mnClaimEscrow = async (oid) => {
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
                if (typeof loadSellerData === 'function') loadSellerData();
            } else {
                const err = await claimRes.json();
                showNotification(err.error || 'PIN incorrecto u error al reclamar', 'error');
            }
        } catch(err) {}
    };

    window.mnRejectOrder = async (oid) => {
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
                if (typeof loadSellerData === 'function') loadSellerData();
            } else {
                const err = await rejectRes.json();
                showNotification(err.error || 'Error al rechazar', 'error');
            }
        } catch(err) {}
    };

    init();
});
