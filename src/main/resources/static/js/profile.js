document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const userStr = sessionStorage.getItem('user');
    if (!userStr) {
        window.location.href = 'index.html';
        return;
    }

    const user = JSON.parse(userStr);

    if (user.sellerApproved) {
        const mn = document.getElementById('miNegocioNavItem');
        if (mn) { mn.classList.remove('hidden'); mn.style.display = ''; }
    }

    // Display user information
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileUsername').textContent = `@${user.username || 'usuario'}`;
    document.getElementById('profileNameFull').textContent = user.name;
    document.getElementById('profileEmailFull').textContent = user.email;
    document.getElementById('profileDocumentFull').textContent = user.document_number || 'No registrado';
    document.getElementById('profileCountryFull').textContent = user.country || 'No registrado';

    // Display profile photo
    const profilePhoto = document.getElementById('profilePhoto');
    const profilePhotoPlaceholder = document.getElementById('profilePhotoPlaceholder');

    function showPhoto(src) {
        profilePhoto.src = src;
        profilePhoto.style.display = 'block';
        profilePhotoPlaceholder.style.display = 'none';
    }

    function showPlaceholder() {
        profilePhoto.style.display = 'none';
        profilePhoto.src = '';
        profilePhotoPlaceholder.style.display = 'flex';
    }

    if (user.profile_photo) {
        showPhoto(user.profile_photo);
    } else {
        showPlaceholder();
    }

    // ==========================================
    // Photo Modal & Logic
    // ==========================================
    const profilePhotoContainer = document.getElementById('profilePhotoContainer');
    const photoModal = document.getElementById('photoModal');
    const photoModalClose = document.getElementById('photoModalClose');
    const photoInput = document.getElementById('photoInput');
    const photoModalDropzone = document.getElementById('photoModalDropzone');
    const deleteBtn = document.getElementById('photoModalDelete');
    const explorerBtn = document.getElementById('photoModalExplorer');

    // Open Modal
    profilePhotoContainer.addEventListener('click', () => {
        photoModal.classList.remove('hidden');
    });

    // Close Modal
    function closeModal() {
        photoModal.classList.add('hidden');
    }

    photoModalClose.addEventListener('click', closeModal);

    photoModal.addEventListener('click', (e) => {
        if (e.target === photoModal) {
            closeModal();
        }
    });

    // Option 1: File Explorer
    explorerBtn.addEventListener('click', () => {
        photoInput.click();
    });

    // Option 2: Drag & Drop (Inside Modal)
    photoModalDropzone.addEventListener('click', () => {
        photoInput.click();
    });

    photoModalDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        photoModalDropzone.classList.add('drag-over');
    });

    photoModalDropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        photoModalDropzone.classList.remove('drag-over');
    });

    photoModalDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        photoModalDropzone.classList.remove('drag-over');

        const file = e.dataTransfer.files[0];
        if (file) uploadFile(file);
    });

    // Option 3: Delete Photo
    deleteBtn.addEventListener('click', async () => {
        if (!user.profile_photo) {
            showNotification('No tienes foto de perfil para eliminar', 'info');
            return;
        }

        if (!confirm('¿Estás seguro de que deseas eliminar tu foto de perfil?')) return;

        try {
            const response = await fetch('/api/delete-profile-photo', {
                method: 'DELETE',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            if (response.ok) {
                showPlaceholder();
                user.profile_photo = null;
                sessionStorage.setItem('user', JSON.stringify(user));
                showNotification('Foto de perfil eliminada', 'success');
                closeModal();
            } else {
                const data = await response.json();
                showNotification(data.error || 'Error al eliminar la foto', 'error');
            }
        } catch (error) {
            console.error('Error deleting photo:', error);
            showNotification('Error al eliminar la foto', 'error');
        }
    });

    // ==========================================
    // File Upload Handler
    // ==========================================
    async function uploadFile(file) {
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            showNotification('La imagen debe ser menor a 5MB', 'error');
            return;
        }

        if (!file.type.startsWith('image/')) {
            showNotification('Solo se permiten archivos de imagen', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('photo', file);

        try {
            const response = await fetch('/api/upload-profile-photo', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id },
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                showPhoto(data.profile_photo);
                user.profile_photo = data.profile_photo;
                sessionStorage.setItem('user', JSON.stringify(user));
                showNotification('Foto de perfil actualizada', 'success');
                closeModal();
            } else {
                showNotification(data.error || 'Error al subir la foto', 'error');
            }
        } catch (error) {
            console.error('Error uploading photo:', error);
            showNotification('Error al subir la foto', 'error');
        }
    }

    photoInput.addEventListener('change', (e) => {
        uploadFile(e.target.files[0]);
        photoInput.value = ''; // reset so same file can be selected again
    });

    // ==========================================
    // Notification helper
    // ==========================================
    function showNotification(message, type = 'info') {
        const existing = document.querySelector('.profile-notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = 'profile-notification';

        const colors = {
            success: { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.3)', color: '#86efac', icon: '' },
            error: { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.3)', color: '#fca5a5', icon: '' },
            info: { bg: 'rgba(109, 40, 217, 0.15)', border: 'rgba(109, 40, 217, 0.3)', color: '#c4b5fd', icon: 'ℹ' }
        };
        const c = colors[type] || colors.info;

        notification.style.cssText = `
            position: fixed; bottom: 2rem; right: 2rem; z-index: 9999;
            background: ${c.bg}; border: 1px solid ${c.border}; color: ${c.color};
            padding: 1rem 1.5rem; border-radius: 12px; font-size: 0.95rem;
            display: flex; align-items: center; gap: 0.75rem;
            backdrop-filter: blur(20px); box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            animation: notifIn 0.3s ease; font-family: inherit;
        `;
        notification.innerHTML = `<span style="font-size: 1.2rem;">${c.icon}</span><span>${message}</span>`;

        if (!document.getElementById('notifStyles')) {
            const style = document.createElement('style');
            style.id = 'notifStyles';
            style.textContent = `
                @keyframes notifIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes notifOut { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(10px); } }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'notifOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // ==========================================
    // Back button
    // ==========================================
    document.getElementById('backBtn').addEventListener('click', () => {
        if (user.role === 'admin') {
            window.location.href = 'admin_dashboard.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    });

    // ==========================================
    // Payment Link & QR Code
    // ==========================================
    const username = user.username || 'usuario';
    const payUrl = `${window.location.origin}/pay.html?u=${username}`;

    // Copy payment link (from username badge button)
    document.getElementById('copyUsernameBtn').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(payUrl);
            const btn = document.getElementById('copyUsernameBtn');
            btn.textContent = '';
            showNotification(' Link de pago copiado al portapapeles', 'success');
            setTimeout(() => {
                btn.textContent = '';
            }, 2000);
        } catch (error) {
            console.error('Error copying link:', error);
            showNotification('No se pudo copiar el link', 'error');
        }
    });

    // Generate QR code for profile sidebar
    const profileQrContainer = document.getElementById('profileQrContainer');
    const profilePayLink = document.getElementById('profilePayLink');

    if (profileQrContainer) {
        new QRCode(profileQrContainer, {
            text: payUrl,
            width: 180,
            height: 180,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    }

    if (profilePayLink) {
        profilePayLink.textContent = payUrl;
    }

    // Copy link button
    const profileCopyLinkBtn = document.getElementById('profileCopyLinkBtn');
    if (profileCopyLinkBtn) {
        profileCopyLinkBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(payUrl);
                profileCopyLinkBtn.textContent = ' Copiado';
                showNotification(' Link de pago copiado', 'success');
                setTimeout(() => {
                    profileCopyLinkBtn.textContent = ' Copiar Link';
                }, 2000);
            } catch (error) {
                showNotification('No se pudo copiar el link', 'error');
            }
        });
    }

    // Download QR button
    const profileDownloadQrBtn = document.getElementById('profileDownloadQrBtn');
    if (profileDownloadQrBtn) {
        profileDownloadQrBtn.addEventListener('click', () => {
            const canvas = profileQrContainer.querySelector('canvas');
            const img = profileQrContainer.querySelector('img');

            let dataUrl;
            if (canvas) {
                dataUrl = canvas.toDataURL('image/png');
            } else if (img) {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = img.naturalWidth || 180;
                tempCanvas.height = img.naturalHeight || 180;
                const ctx = tempCanvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                dataUrl = tempCanvas.toDataURL('image/png');
            }

            if (dataUrl) {
                const link = document.createElement('a');
                link.download = 'VeloPay-qr.png';
                link.href = dataUrl;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showNotification('QR descargado', 'success');
            } else {
                showNotification('No se pudo descargar el QR', 'error');
            }
        });
    }

    // ==========================================
    // Fetch and display user cards
    // ==========================================
    let selectedCardIds = new Set();

    fetchUserCards();

    async function fetchUserCards() {
        try {
            const response = await fetch('/api/cards', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });
            if (response.ok) {
                const cards = await response.json();
                renderProfileCards(cards);
            }
        } catch (error) {
            console.error('Error fetching cards:', error);
        }
    }

    function detectCardType(number) {
        const clean = number.replace(/\s/g, '');
        if (clean.startsWith('4')) return 'Visa';
        if (clean.startsWith('5') || clean.startsWith('2')) return 'Mastercard';
        if (clean.startsWith('3')) return 'Amex';
        return 'Card';
    }

    function getCardGradient(type) {
        const gradients = {
            'Visa': 'linear-gradient(135deg, #1a1a6b 0%, #4f46e5 40%, #6d28d9 100%)',
            'Mastercard': 'linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #6d28d9 100%)',
            'Amex': 'linear-gradient(135deg, #059669 0%, #10b981 50%, #047857 100%)',
            'Card': 'linear-gradient(135deg, #374151 0%, #6b7280 50%, #4b5563 100%)'
        };
        return gradients[type] || gradients['Card'];
    }

    function maskCardNumber(number) {
        const clean = number.replace(/\s/g, '');
        const last4 = clean.slice(-4);
        return `**** **** **** ${last4}`;
    }

    function renderProfileCards(cards) {
        const cardsList = document.getElementById('profileCardsList');
        const noCardsText = document.getElementById('profileNoCardsText');
        const toolbar = document.getElementById('cardsDeleteToolbar');

        cardsList.innerHTML = '';
        selectedCardIds.clear();
        updateDeleteToolbar();

        if (cards.length === 0) {
            noCardsText.style.display = 'block';
            toolbar.style.display = 'none';
            return;
        }

        noCardsText.style.display = 'none';

        cards.forEach(card => {
            const cardType = detectCardType(card.cardNumber);
            const masked = maskCardNumber(card.cardNumber);
            const gradient = getCardGradient(cardType);

            const cardEl = document.createElement('div');
            cardEl.className = 'profile-bank-card';
            cardEl.dataset.cardId = card.id;
            cardEl.style.background = gradient;

            cardEl.innerHTML = `
                <div class="card-select-check" data-card-id="${card.id}"></div>
                <span class="card-type-badge">${cardType}</span>
                <div class="card-chip-mini"></div>
                <div class="card-number-display">${masked}</div>
                <div class="card-bottom">
                    <div>
                        <div style="font-size: 0.65rem; opacity: 0.6; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Titular</div>
                        <div class="card-holder-name">${card.cardHolder}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 0.65rem; opacity: 0.6; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Expira</div>
                        <div class="card-expiry-display">${card.expiry}</div>
                    </div>
                </div>
            `;

            // Toggle selection on click
            const checkEl = cardEl.querySelector('.card-select-check');

            checkEl.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleCardSelection(card.id, cardEl);
            });

            cardEl.addEventListener('click', () => {
                toggleCardSelection(card.id, cardEl);
            });

            cardsList.appendChild(cardEl);
        });
    }

    function toggleCardSelection(cardId, cardEl) {
        if (selectedCardIds.has(cardId)) {
            selectedCardIds.delete(cardId);
            cardEl.classList.remove('selected');
            cardEl.querySelector('.card-select-check').textContent = '';
        } else {
            selectedCardIds.add(cardId);
            cardEl.classList.add('selected');
            cardEl.querySelector('.card-select-check').textContent = '';
        }
        updateDeleteToolbar();
    }

    function updateDeleteToolbar() {
        const toolbar = document.getElementById('cardsDeleteToolbar');
        const countEl = document.getElementById('selectedCardCount');
        const count = selectedCardIds.size;

        if (count > 0) {
            toolbar.style.display = 'flex';
            countEl.textContent = `${count} tarjeta${count > 1 ? 's' : ''} seleccionada${count > 1 ? 's' : ''}`;
        } else {
            toolbar.style.display = 'none';
        }
    }

    // Delete selected button
    document.getElementById('btnDeleteSelected').addEventListener('click', () => {
        if (selectedCardIds.size === 0) return;
        showDeleteConfirmation();
    });

    function showDeleteConfirmation() {
        const count = selectedCardIds.size;
        const overlay = document.createElement('div');
        overlay.className = 'confirm-delete-overlay';
        overlay.innerHTML = `
            <div class="confirm-delete-modal">
                <div class="confirm-icon">âš ï¸</div>
                <h3>¿Eliminar tarjetas?</h3>
                <p>Estás a punto de eliminar <strong>${count} tarjeta${count > 1 ? 's' : ''}</strong>. Esta acción no se puede deshacer.</p>
                <div class="confirm-actions">
                    <button class="btn-cancel-delete" id="cancelDeleteBtn">Cancelar</button>
                    <button class="btn-confirm-delete" id="confirmDeleteBtn">Eliminar</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('#cancelDeleteBtn').addEventListener('click', () => {
            overlay.remove();
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });

        overlay.querySelector('#confirmDeleteBtn').addEventListener('click', async () => {
            overlay.remove();
            await deleteSelectedCards();
        });
    }

    async function deleteSelectedCards() {
        const idsToDelete = [...selectedCardIds];
        let successCount = 0;
        let errorCount = 0;

        // Animate cards being removed
        idsToDelete.forEach(id => {
            const cardEl = document.querySelector(`.profile-bank-card[data-card-id="${id}"]`);
            if (cardEl) cardEl.classList.add('removing');
        });

        // Wait for animation
        await new Promise(resolve => setTimeout(resolve, 400));

        for (const cardId of idsToDelete) {
            try {
                const response = await fetch(`/api/cards/${cardId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
                });

                if (response.ok) {
                    successCount++;
                } else {
                    errorCount++;
                }
            } catch (error) {
                console.error('Error deleting card:', error);
                errorCount++;
            }
        }

        if (successCount > 0) {
            showNotification(`${successCount} tarjeta${successCount > 1 ? 's' : ''} eliminada${successCount > 1 ? 's' : ''} correctamente`, 'success');
        }
        if (errorCount > 0) {
            showNotification(`Error al eliminar ${errorCount} tarjeta${errorCount > 1 ? 's' : ''}`, 'error');
        }

        selectedCardIds.clear();
        fetchUserCards();
    }


    // ==========================================
    // Profile Edit Logic
    // ==========================================
    const toggleEditBtn = document.getElementById('toggleEditBtn');
    const viewModeInfo = document.getElementById('viewModeInfo');
    const editProfileForm = document.getElementById('editProfileForm');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const editNameInput = document.getElementById('editNameInput');
    const editEmailInput = document.getElementById('editEmailInput');

    if (toggleEditBtn) {
        toggleEditBtn.addEventListener('click', () => {
            viewModeInfo.classList.add('hidden');
            editProfileForm.classList.remove('hidden');
            toggleEditBtn.classList.add('hidden');

            // Pre-fill
            editNameInput.value = user.name;
            editEmailInput.value = user.email;
        });
    }

    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', () => {
            viewModeInfo.classList.remove('hidden');
            editProfileForm.classList.add('hidden');
            toggleEditBtn.classList.remove('hidden');
        });
    }

    if (editProfileForm) {
        editProfileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newName = editNameInput.value.trim();
            const newEmail = editEmailInput.value.trim();

            try {
                const response = await fetch('/api/users/update', {
                    method: 'PUT',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json', 'x-user-id': user.id },
                    body: JSON.stringify({ name: newName, email: newEmail })
                });

                const data = await response.json();

                if (response.ok) {
                    user.name = data.user.name;
                    user.email = data.user.email;
                    sessionStorage.setItem('user', JSON.stringify(user));

                    // Update UI
                    document.getElementById('profileName').textContent = user.name;
                    document.getElementById('profileEmail').textContent = user.email;
                    document.getElementById('profileNameFull').textContent = user.name;
                    document.getElementById('profileEmailFull').textContent = user.email;

                    showNotification('Perfil actualizado correctamente', 'success');
                    cancelEditBtn.click(); // Close form
                } else {
                    showNotification(data.error || 'Error al actualizar perfil', 'error');
                }
            } catch (error) {
                console.error('Error updating profile:', error);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    // ==========================================
    // Password Change Logic
    // ==========================================
    const changePasswordBtn = document.getElementById('changePasswordBtn');
    const changePasswordForm = document.getElementById('changePasswordForm');
    const cancelPasswordBtn = document.getElementById('cancelPasswordBtn');

    if (changePasswordBtn) {
        changePasswordBtn.addEventListener('click', () => {
            changePasswordBtn.classList.add('hidden');
            changePasswordForm.classList.remove('hidden');
        });
    }

    if (cancelPasswordBtn) {
        cancelPasswordBtn.addEventListener('click', () => {
            changePasswordForm.classList.add('hidden');
            changePasswordBtn.classList.remove('hidden');
            changePasswordForm.reset();
        });
    }

    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;

            if (newPassword.length < 6) {
                showNotification('La contraseña debe tener al menos 6 caracteres', 'error');
                return;
            }

            try {
                const response = await fetch('/api/users/change-password', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json', 'x-user-id': user.id },
                    body: JSON.stringify({ currentPassword, newPassword })
                });

                const data = await response.json();

                if (response.ok) {
                    showNotification('Contraseña actualizada', 'success');
                    cancelPasswordBtn.click();
                } else {
                    showNotification(data.error || 'Error al cambiar contraseña', 'error');
                }
            } catch (error) {
                console.error('Error changing password:', error);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    // ==========================================
    // KYC Logic
    // ==========================================
    const kycStatusBadge = document.getElementById('kycStatusBadge');
    const kycUploadForm = document.getElementById('kycUploadForm');
    const formKyc = document.getElementById('formKyc');
    
    function renderKycStatus() {
        if (!user.kycStatus || user.kycStatus === 'none') {
            kycStatusBadge.textContent = 'No Verificado';
            kycStatusBadge.style.background = 'rgba(239, 68, 68, 0.15)';
            kycStatusBadge.style.color = '#ef4444';
            kycUploadForm.style.display = 'block';
            
            // Re-check just in case we have backend simulated validation
            kycUploadForm.innerHTML = `
                <div style="background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <strong style="color: #fca5a5;">Atención:</strong> Tu simulación KYC asume verificación facial contra tu perfil. Asegúrate de tener nombre/DNI guardados en el perfil antes.
                </div>
            ` + kycUploadForm.innerHTML;
            
        } else if (user.kycStatus === 'pending') {
            kycStatusBadge.textContent = 'En Revisión';
            kycStatusBadge.style.background = 'rgba(250, 204, 21, 0.15)';
            kycStatusBadge.style.color = '#facc15';
            kycUploadForm.style.display = 'none';
        } else if (user.kycStatus === 'verified') {
            kycStatusBadge.textContent = 'Verificado ';
            kycStatusBadge.style.background = 'rgba(16, 185, 129, 0.15)';
            kycStatusBadge.style.color = '#10b981';
            kycUploadForm.style.display = 'none';
        } else if (user.kycStatus === 'rejected') {
            kycStatusBadge.textContent = 'Rechazado ';
            kycStatusBadge.style.background = 'rgba(239, 68, 68, 0.15)';
            kycStatusBadge.style.color = '#ef4444';
            kycUploadForm.style.display = 'block';
        }
    }
    
    renderKycStatus();
    
    if (formKyc) {
        formKyc.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('submitKycBtn');
            const originalText = btn.textContent;
            btn.textContent = 'Procesando biometría y subiendo (Simulado)...';
            btn.disabled = true;
            
            try {
                // In a real scenario, we would upload to S3 using FormData.
                // Here we call the backend submit KYC endpoint.
                // Assuming KYCService simulated endpoint takes POST /api/kyc/submit empty body for demonstration
                // or S3 form data. We will just send a mock request to the update-kyc status route since 
                // we're simulating the process. We will hit user update to set it to pending.
                const res = await fetch('/api/users/update', {
                    method: 'PUT',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kycStatus: 'pending' }) // Simulating successful submission triggering 'pending'
                });
                
                if (res.ok) {
                    showNotification('Documentos subidos. Identidad en revisión.', 'success');
                    user.kycStatus = 'pending';
                    sessionStorage.setItem('user', JSON.stringify(user));
                    renderKycStatus();
                } else {
                    showNotification('Error al iniciar KYC', 'error');
                }
            } catch (error) {
                console.error(error);
                showNotification('Error de conexión', 'error');
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    }

});

