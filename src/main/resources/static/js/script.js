document.addEventListener('DOMContentLoaded', () => {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const loginModal = document.getElementById('loginModal');
    const registerModal = document.getElementById('registerModal');
    const closeLoginBtn = document.getElementById('closeLoginModal');
    const closeRegisterBtn = document.getElementById('closeRegisterModal');
    const openRegisterLink = document.getElementById('openRegisterModal');
    const openLoginLink = document.getElementById('openLoginModal');

    // Check for returnTo or toast messages for payments
    const urlParams = new URLSearchParams(window.location.search);
    const returnTo = urlParams.get('returnTo');

    function openModal(modal) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.add('active');
        }, 10);
    }

    function showNotification(message, type = 'error') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.style.position = 'fixed';
        toast.style.bottom = '20px';
        toast.style.right = '20px';
        toast.style.backgroundColor = type === 'error' ? '#ef4444' : '#10b981';
        toast.style.color = '#ffffff';
        toast.style.padding = '12px 24px';
        toast.style.borderRadius = '8px';
        toast.style.zIndex = '10000';
        toast.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
        toast.style.transition = 'opacity 0.3s ease';
        toast.style.fontWeight = '500';
        toast.textContent = message;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    function closeAllModals(except = null) {
        if (loginModal !== except) closeModal(loginModal);
        if (registerModal !== except) closeModal(registerModal);
    }

    // Aesthetic redirection for payments
    if (returnTo && returnTo.includes('amount=')) {
        setTimeout(() => {
            openModal(loginModal);
            showNotification('Para completar esta transacción, por favor inicia sesión en tu cuenta VeloPay', 'info');
        }, 500);
    }

    // Open modals
    loginBtn.addEventListener('click', () => {
        closeAllModals(loginModal);
        openModal(loginModal);
    });

    registerBtn.addEventListener('click', () => {
        closeAllModals(registerModal);
        openModal(registerModal);
    });

    // Close modals
    closeLoginBtn.addEventListener('click', () => closeModal(loginModal));
    closeRegisterBtn.addEventListener('click', () => closeModal(registerModal));

    // Switch between modals
    openRegisterLink.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal(loginModal);
        setTimeout(() => openModal(registerModal), 300);
    });

    openLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal(registerModal);
        setTimeout(() => openModal(loginModal), 300);
    });

    // Close on overlay click
    loginModal.addEventListener('click', (e) => {
        if (e.target === loginModal) {
            closeModal(loginModal);
        }
    });

    registerModal.addEventListener('click', (e) => {
        if (e.target === registerModal) {
            closeModal(registerModal);
        }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });

    // Login form submission
    const loginFormEl = document.getElementById('loginFormEl');
    loginFormEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();

            if (response.ok) {
                sessionStorage.setItem('user', JSON.stringify(data.user));
                sessionStorage.setItem('token', data.token);
                
                if (returnTo) {
                    window.location.href = returnTo;
                } else if (data.user.role === 'admin') {
                    window.location.href = 'admin/index.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            } else {
                showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            showNotification('An error occurred. Please try again.', 'error');
        }
    });

    // Username availability checker
    const usernameInput = document.getElementById('regUsername');
    const usernameStatus = document.getElementById('usernameStatus');
    let usernameCheckTimeout;

    if (usernameInput) {
        usernameInput.addEventListener('input', () => {
            clearTimeout(usernameCheckTimeout);
            const username = usernameInput.value.trim();

            if (username.length < 3) {
                usernameStatus.style.display = 'none';
                return;
            }

            usernameCheckTimeout = setTimeout(async () => {
                try {
                    const response = await fetch(`/api/check-username/${username}`);
                    const data = await response.json();

                    usernameStatus.style.display = 'block';
                    if (data.available) {
                        usernameStatus.textContent = '✓ Disponible';
                        usernameStatus.style.color = '#10b981';
                    } else {
                        usernameStatus.textContent = '✗ No disponible';
                        usernameStatus.style.color = '#ef4444';
                    }
                } catch (error) {
                    console.error('Error checking username:', error);
                }
            }, 500);
        });
    }

    // Initialize Country Selector
    if (window.setupCountrySelector) {
        setupCountrySelector('regCountry', 'regCountryWrapper', 'regCountrySuggestions');
    }

    // Register form submission
    const registerFormEl = document.getElementById('registerFormEl');
    registerFormEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const documentType = document.getElementById('regDocumentType').value;
        const documentNumber = document.getElementById('regDocumentNumber').value;
        const country = document.getElementById('regCountry').value;
        const password = document.getElementById('regPassword').value;

        console.log('[DEBUG] Registration Payload:', { name, username, email, documentType, documentNumber, country, password });

        if (!name) return showNotification('Por favor ingresa tu nombre', 'error');
        if (!username) return showNotification('Por favor ingresa tu usuario', 'error');
        if (!email) return showNotification('Por favor ingresa tu email', 'error');
        if (!documentType) return showNotification('Por favor selecciona un tipo de documento', 'error');
        if (!documentNumber) return showNotification('Por favor ingresa tu nÃºmero de documento', 'error');
        if (!country) return showNotification('Por favor selecciona tu paÃ­s', 'error');
        if (!password) return showNotification('Por favor ingresa una contraseÃ±a', 'error');

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, username, email, documentType, documentNumber, country, password })
            });
            const data = await response.json();

            if (response.ok) {
                showNotification('Â¡Registro exitoso! Ahora puedes iniciar sesiÃ³n.', 'success');
                // Switch to login modal
                closeModal(registerModal);
                setTimeout(() => openModal(loginModal), 300);
                // Clear registration form
                registerFormEl.reset();
            } else {
                showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            showNotification('An error occurred. Please try again.', 'error');
        }
    });
});
