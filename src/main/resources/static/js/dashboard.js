document.addEventListener('DOMContentLoaded', () => { // Reload Trigger HQ
    let user = JSON.parse(sessionStorage.getItem('user'));

    // Stripe Variables
    let stripe;
    let elements;
    let cardElement;

    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    if (user.sellerApproved) {
        const mn = document.getElementById('miNegocioNavItem');
        if (mn) { mn.classList.remove('hidden'); mn.style.display = ''; }
    }

    if (user.status === 'inactive') {
        setTimeout(() => {
            showNotification('Tu cuenta está desactivada por un administrador. Funciones restringidas.', 'error');
            const btnsToDisable = [
                'quickSendBtn', 'quickDepositBtn', 'pocketAddMoneyBtn', 
                'pocketWithdrawBtn', 'pocketDeleteBtn', 'newBudgetBtn'
            ];
            btnsToDisable.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.disabled = true;
            });
        }, 800);
    }

    const pendingTier = localStorage.getItem('pending_tier');
    if (pendingTier && user) {
        localStorage.setItem('user_tier_' + user.id, pendingTier);
        localStorage.removeItem('pending_tier');
    }

    // Check for required profile fields (Force Update)
    setTimeout(() => {
        const forceUpdateModal = document.getElementById('forceUpdateModal');

        // Check if user has country and document_number
        if ((!user.country || !user.document_number) && forceUpdateModal) {
            forceUpdateModal.classList.remove('hidden');
            forceUpdateModal.classList.add('active');

            // Initialize country selector for update modal
            if (window.setupCountrySelector) {
                setupCountrySelector('updateCountry', 'updateCountryWrapper', 'updateCountrySuggestions');
            }
        }
    }, 500); // Small delay to ensure DOM is ready and prevent conflict with other modals

    const forceUpdateForm = document.getElementById('forceUpdateForm');
    if (forceUpdateForm) {
        forceUpdateForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const documentNumber = document.getElementById('updateDocumentNumber').value.trim();
            const country = document.getElementById('updateCountry').value.trim();

            console.log('[DEBUG] Force Update Payload:', { documentNumber, country });

            if (!documentNumber) {
                showNotification('El Número de Documento es obligatorio', 'error');
                return;
            }
            if (!country) {
                showNotification('El País es obligatorio', 'error');
                return;
            }

            try {
                const response = await fetch('/api/users/update', {
                    method: 'PUT',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                        'Content-Type': 'application/json',
                        'x-user-id': user.id
                    },
                    body: JSON.stringify({ documentNumber, country })
                });

                const data = await response.json();

                if (response.ok) {
                    // Update local user object
                    user.document_number = documentNumber;
                    user.country = country;
                    sessionStorage.setItem('user', JSON.stringify(user));

                    showNotification('Perfil actualizado correctamente', 'success');

                    // Close modal
                    const modal = document.getElementById('forceUpdateModal');
                    if (modal) {
                        modal.classList.remove('active');
                        setTimeout(() => modal.classList.add('hidden'), 300);
                    }
                } else {
                    showNotification(data.error || 'Error al actualizar', 'error');
                }
            } catch (error) {
                console.error('Error updating profile:', error);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    // Initialize Stripe
    async function initializeStripe() {
        try {
            const response = await fetch('/api/stripe-config');
            const { publishableKey } = await response.json();
            stripe = Stripe(publishableKey);
            elements = stripe.elements();

            // Create Card Element style
            const style = {
                base: {
                    color: "#ffffff",
                    fontFamily: '"Outfit", sans-serif',
                    fontSmoothing: "antialiased",
                    fontSize: "16px",
                    "::placeholder": {
                        color: "#aab7c4"
                    }
                },
                invalid: {
                    color: "#fa755a",
                    iconColor: "#fa755a"
                }
            };

            cardElement = elements.create("card", { style: style });

            // Mount only when modal is open (handled in open logic)
        } catch (error) {
            console.error('Error initializing Stripe:', error);
        }
    }
    initializeStripe();

    let selectedDepositSource = null;

    // Elements
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userUsernameDisplay = document.getElementById('userUsernameDisplay');
    const balanceDisplay = document.getElementById('balanceDisplay');
    const logoutBtn = document.getElementById('logoutBtn');
    const profileIcon = document.getElementById('profileIcon');
    const profileDropdown = document.getElementById('profileDropdown');
    const greetingDisplay = document.getElementById('greetingDisplay');
    const statsIncome = document.getElementById('statsIncome');
    const statsExpense = document.getElementById('statsExpense');

    const quickDepositBtn = document.getElementById('quickDepositBtn');
    const quickSendBtn = document.getElementById('quickSendBtn');
    const actionQr = document.getElementById('actionQr');
    const actionLink = document.getElementById('actionLink');
    const addFirstCardBtn = document.getElementById('addFirstCardBtn');

    // Modals
    const depositOptionsModal = document.getElementById('depositOptionsModal');
    const addCardModal = document.getElementById('addCardModal');
    const depositAmountModal = document.getElementById('depositAmountModal');
    const createBudgetModal = document.getElementById('createBudgetModal');
    const budgetExpenseModal = document.getElementById('budgetExpenseModal');
    const budgetDeleteModal = document.getElementById('budgetDeleteModal');

    // Forms
    const addCardForm = document.getElementById('addCardForm');
    const depositAmountForm = document.getElementById('depositAmountForm');

    // Sections
    const cardsList = document.getElementById('cardsList');
    const cardsInfoText = document.getElementById('cardsInfoText');
    const depositSavedCardsList = document.getElementById('depositSavedCardsList');
    const savedCardsSection = document.getElementById('savedCardsSection');
    const transactionsList = document.getElementById('transactionsList');

    // Interactive Card Elements
    const interactiveCard = document.getElementById('interactiveCard');
    const displayNumber = document.getElementById('displayNumber');
    const displayName = document.getElementById('displayName');
    const displayExpiry = document.getElementById('displayExpiry');
    const displayCvv = document.getElementById('displayCvv');

    const inputName = document.getElementById('cardName');
    const inputNumber = document.getElementById('cardNumber');
    const inputExpiry = document.getElementById('cardExpiry');
    const inputCvv = document.getElementById('cardCvv');

    // Display User Data
    if (userNameDisplay) userNameDisplay.textContent = user.name;
    if (userUsernameDisplay) userUsernameDisplay.textContent = user.username ? `@${user.username}` : '';
    balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

    // Greeting Logic
    if (greetingDisplay) {
        const hour = new Date().getHours();
        let greeting = 'Hola';
        if (hour < 12) greeting = 'Buenos días';
        else if (hour < 18) greeting = 'Buenas tardes';
        else greeting = 'Buenas noches';
        greetingDisplay.textContent = `${greeting}, ${user.name.split(' ')[0]} `;
    }

    // Profile Photo Logic
    const profilePhotoIcon = document.getElementById('profilePhotoIcon');
    const profilePlaceholderIcon = document.getElementById('profilePlaceholderIcon');
    const profilePhotoDropdown = document.getElementById('profilePhotoDropdown');
    const profilePlaceholderDropdown = document.getElementById('profilePlaceholderDropdown');

    function updateProfilePhotos(photoUrl) {
        if (photoUrl) {
            profilePhotoIcon.src = photoUrl;
            profilePhotoIcon.style.display = 'block';
            profilePlaceholderIcon.style.display = 'none';
            profilePhotoDropdown.src = photoUrl;
            profilePhotoDropdown.style.display = 'block';
            profilePlaceholderDropdown.style.display = 'none';
        } else {
            profilePhotoIcon.style.display = 'none';
            profilePlaceholderIcon.style.display = 'flex';
            profilePhotoDropdown.style.display = 'none';
            profilePlaceholderDropdown.style.display = 'flex';
        }
    }
    updateProfilePhotos(user.profile_photo);

    // Profile Dropdown Logic
    let isDropdownOpen = false;
    if (profileIcon) {
        profileIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            isDropdownOpen = !isDropdownOpen;
            if (isDropdownOpen) profileDropdown.classList.remove('hidden');
            else profileDropdown.classList.add('hidden');
        });
    }

    document.addEventListener('click', (e) => {
        if (!profileIcon.contains(e.target) && !profileDropdown.contains(e.target)) {
            profileDropdown.classList.add('hidden');
            isDropdownOpen = false;
        }
    });

    const profileDropdownClose = document.getElementById('profileDropdownClose');
    if (profileDropdownClose) {
        profileDropdownClose.addEventListener('click', (e) => {
            e.stopPropagation();
            profileDropdown.classList.add('hidden');
            isDropdownOpen = false;
        });
    }

    const profileBtn = document.getElementById('profileBtn');
    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            window.location.href = 'profile.html';
        });
    }

    // Logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.removeItem('user');
            window.location.href = 'index.html';
        });
    }

    // Modal Helpers
    function openModal(modal) {
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.add('active'), 10);
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }

    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            closeModal(document.getElementById(btn.getAttribute('data-modal')));
        });
    });

    // Card Type Detection
    function getCardType(number) {
        const cleanNumber = number.replace(/\s/g, '');
        if (cleanNumber.startsWith('4')) return 'visa';
        if (cleanNumber.startsWith('5') || cleanNumber.startsWith('2')) return 'mastercard';
        return 'visa';
    }

    function updateCardLogo(cardType) {
        const logoElements = document.querySelectorAll('.card-logo-visual');
        if (cardType === 'visa') {
            logoElements.forEach(el => {
                el.innerHTML = '<img src="css/logos/Visa_Logo.png" style="width: 60px; height: auto;" alt="Visa">';
            });
        } else if (cardType === 'mastercard') {
            logoElements.forEach(el => {
                el.innerHTML = '<img src="css/logos/mastercard-logo-logok-15.png" style="width: 50px; height: auto;" alt="Mastercard">';
            });
        }
    }

    // Interactive Card Logic
    if (inputCvv) {
        inputCvv.addEventListener('focus', () => interactiveCard.classList.add('flipped'));
        inputCvv.addEventListener('blur', () => interactiveCard.classList.remove('flipped'));
    }

    if (inputName) {
        inputName.addEventListener('input', (e) => {
            displayName.textContent = e.target.value.toUpperCase() || 'NOMBRE APELLIDO';
        });
    }

    if (inputNumber) {
        inputNumber.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            val = val.substring(0, 16);
            let formatted = val.match(/.{1,4}/g)?.join(' ') || '';
            e.target.value = formatted;
            displayNumber.textContent = formatted || '#### #### #### ####';

            if (val.length > 0) {
                const cardType = getCardType(val);
                updateCardLogo(cardType);
            }
        });
    }

    if (inputExpiry) {
        inputExpiry.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            if (val.length >= 2) val = val.substring(0, 2) + '/' + val.substring(2, 4);
            e.target.value = val;
            displayExpiry.textContent = val || 'MM/YY';
        });
    }

    if (inputCvv) {
        inputCvv.addEventListener('input', (e) => {
            displayCvv.textContent = e.target.value || '***';
        });
    }

    // Deposit & Card Flow
    // Deposit & Card Flow
    if (quickDepositBtn) {
        quickDepositBtn.addEventListener('click', () => {
            renderDepositSavedCards();
            openModal(depositOptionsModal);
        });
    }

    if (actionQr) {
        actionQr.addEventListener('click', async () => {
            await showQRModal();
        });
    }

    if (actionLink) {
        actionLink.addEventListener('click', async () => {
            await showLinkModal();
        });
    }
    const paypalBtn = document.getElementById('paypalOptionBtn');
    if (paypalBtn) {
        paypalBtn.addEventListener('click', () => {
            closeModal(depositOptionsModal);
            setTimeout(() => {
                const paypalModal = document.getElementById('paypalDepositModal');
                if (paypalModal) {
                    openModal(paypalModal);
                }
            }, 300);
        });
    }

    // PayPal Integration
    let paypalSdkLoaded = false;

    function loadPayPalSDK() {
        return new Promise((resolve, reject) => {
            if (paypalSdkLoaded && window.paypal) {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://www.paypal.com/sdk/js?client-id=Af__5HbaAc0AsxAiOZeTE0UTdMQspsh3VqtXQ9A6oBlBYXz9goVpzAxvLcCGDr4IRmJMGBhStiyNDq5U&currency=USD';
            script.onload = () => {
                paypalSdkLoaded = true;
                resolve();
            };
            script.onerror = () => reject(new Error('Failed to load PayPal SDK'));
            document.head.appendChild(script);
        });
    }

    window.initPayPalButtons = async function () {
        const amountInput = document.getElementById('paypalAmount');
        const amount = parseFloat(amountInput.value);
        const container = document.getElementById('paypal-button-container');
        const confirmBtn = document.getElementById('paypalConfirmAmountBtn');

        if (!amount || amount < 1) {
            showNotification('El monto minimo es $1.00 USD', 'error');
            return;
        }
        if (amount > 10000) {
            showNotification('El monto maximo es 10,000.00 USD', 'error');
            return;
        }

        // Show loading state
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Cargando PayPal...';

        try {
            await loadPayPalSDK();

            // Clear previous buttons
            container.innerHTML = '';
            container.style.display = 'block';
            confirmBtn.style.display = 'none';
            amountInput.disabled = true;

            window.paypal.Buttons({
                style: {
                    shape: 'rect',
                    layout: 'vertical',
                    color: 'gold',
                    label: 'paypal',
                },
                createOrder: async () => {
                    try {
                        const response = await fetch('/api/paypal/create-order', {
                            method: 'POST',
                            headers: {
                                'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ amount: amount })
                        });
                        const text = await response.text();
                        const data = JSON.parse(text);

                        if (data.id) {
                            return data.id;
                        }
                        throw new Error(data.error || 'Error al crear orden de PayPal');
                    } catch (error) {
                        console.error('PayPal createOrder error:', error);
                        showNotification('Error al crear la orden de PayPal: ' + error.message, 'error');
                        throw error;
                    }
                },
                onApprove: async (data) => {
                    try {
                        showNotification('Procesando pago...', 'info');

                        const response = await fetch('/api/paypal/capture-order', {
                            method: 'POST',
                            headers: {
                                'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ orderId: data.orderID })
                        });
                        const result = await response.json();

                        if (response.ok) {
                            showNotification(`¡Recarga PayPal exitosa de ${amount.toFixed(2)} USD!`, 'success');

                            // Update local user balance
                            user.balance = (user.balance || 0) + amount;
                            sessionStorage.setItem('user', JSON.stringify(user));
                            balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

                            // Close modal and refresh
                            const paypalModal = document.getElementById('paypalDepositModal');
                            closeModal(paypalModal);
                            fetchTransactions();

                            // Reset the form for next time
                            amountInput.value = '';
                            amountInput.disabled = false;
                            container.innerHTML = '';
                            container.style.display = 'none';
                            confirmBtn.style.display = 'block';
                            confirmBtn.disabled = false;
                            confirmBtn.textContent = 'Continuar con PayPal';
                        } else {
                            showNotification(result.error || 'Error al procesar el pago', 'error');
                        }
                    } catch (error) {
                        console.error('PayPal capture error:', error);
                        showNotification('Error al capturar el pago de PayPal', 'error');
                    }
                },
                onCancel: () => {
                    showNotification('Pago cancelado', 'info');
                    // Reset for retry
                    amountInput.disabled = false;
                    container.innerHTML = '';
                    container.style.display = 'none';
                    confirmBtn.style.display = 'block';
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = 'Continuar con PayPal';
                },
                onError: (err) => {
                    console.error('PayPal Buttons error:', err);
                    showNotification('Error en PayPal. Intenta de nuevo.', 'error');
                    amountInput.disabled = false;
                    container.innerHTML = '';
                    container.style.display = 'none';
                    confirmBtn.style.display = 'block';
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = 'Continuar con PayPal';
                }
            }).render('#paypal-button-container');
        } catch (error) {
            console.error('Error loading PayPal:', error);
            showNotification('Error al cargar PayPal SDK', 'error');
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Continuar con PayPal';
        }
    };

    const newCardBtn = document.getElementById('newCardOptionBtn');
    if (newCardBtn) {
        newCardBtn.addEventListener('click', () => {
            selectedDepositSource = { type: 'new_card' };
            document.getElementById('depositSourceLabel').textContent = `Desde: Nueva Tarjeta`;
            closeModal(depositOptionsModal);
            setTimeout(() => {
                openModal(depositAmountModal);
                mountStripeElement();
            }, 300);
        });
    }

    if (addFirstCardBtn) {
        addFirstCardBtn.addEventListener('click', () => openModal(addCardModal));
    }

    addCardForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const cardData = {
            userId: user.id,
            holder: inputName.value,
            number: inputNumber.value.replace(/\s/g, ''),
            expiry: inputExpiry.value,
            cvv: inputCvv.value,
            type: 'credit'
        };

        try {
            const response = await fetch('/api/cards', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                body: JSON.stringify(cardData)
            });

            if (response.ok) {
                showNotification('¡Tarjeta guardada exitosamente!', 'success');
                closeModal(addCardModal);
                addCardForm.reset();
                displayName.textContent = 'NOMBRE APELLIDO';
                displayNumber.textContent = '#### #### #### ####';
                displayExpiry.textContent = 'MM/YY';
                updateCardLogo('visa');
                fetchCards();
            } else {
                const errorData = await response.json();
                showNotification(errorData.error || 'Error al guardar la tarjeta', 'error');
            }
        } catch (error) {
            console.error('Error saving card:', error);
            showNotification('Error al guardar la tarjeta', 'error');
        }
    });

    async function fetchCards() {
        try {
            const response = await fetch('/api/cards', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });
            const cards = await response.json();

            cardsList.innerHTML = '';

            if (cards.length === 0) {
                cardsInfoText.textContent = 'No tienes tarjetas guardadas.';
                cardsList.classList.add('hidden');
            } else {
                cardsInfoText.textContent = 'Tu tarjeta principal:';
                cardsList.classList.remove('hidden');

                const primaryCard = cards[0];
                const cardEl = document.createElement('div');
                cardEl.className = 'stacked-card card-gradient-0 active';

                const last4 = primaryCard.cardNumber.slice(-4);
                const cardType = getCardType(primaryCard.cardNumber);
                const logoPath = cardType === 'visa' ? 'css/logos/Visa_Logo.png' : 'css/logos/mastercard-logo-logok-15.png';
                const logoWidth = cardType === 'visa' ? '60px' : '50px';

                cardEl.style.zIndex = 0;

                cardEl.innerHTML = `
                    <div class="card-chip"></div>
                    <div class="card-expiry">${primaryCard.expiry}</div>
                    <div class="card-number">**** **** **** ${last4}</div>
                    <div class="card-holder">${primaryCard.cardHolder}</div>
                    <div class="card-logo"><img src="${logoPath}" style="width: ${logoWidth}; height: auto;" alt="${cardType}"></div>
                `;

                cardsList.appendChild(cardEl);
            }
        } catch (error) {
            console.error('Error fetching cards:', error);
        }
    }

    function mountStripeElement() {
        const container = document.getElementById('stripe-card-element');
        if (cardElement && container) {
            // Check if already mounted
            if (container.childElementCount === 0) {
                cardElement.mount('#stripe-card-element');
            }
        }
    }

    async function renderDepositSavedCards() {
        try {
            const response = await fetch('/api/cards', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });
            const cards = await response.json();

            depositSavedCardsList.innerHTML = '';

            if (cards.length > 0) {
                savedCardsSection.classList.remove('hidden');
                cards.forEach((card, index) => {
                    const item = document.createElement('div');
                    item.className = 'saved-card-item';

                    const colorClass = `card-gradient-${index % 5}`;
                    const last4 = card.cardNumber.slice(-4);
                    const cardType = getCardType(card.cardNumber);
                    const cardTypeName = cardType === 'visa' ? 'Visa' : 'Mastercard';

                    item.innerHTML = `
                        <div class="saved-card-mini-visual ${colorClass}"></div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600;">${cardTypeName} terminada en ${last4}</div>
                            <div style="font-size: 0.8rem; color: var(--text-secondary);">Exp: ${card.expiry}</div>
                        </div>
                        <div>âž¡ï¸</div>
                    `;

                    item.addEventListener('click', () => {
                        selectedDepositSource = card;
                        document.getElementById('depositSourceLabel').textContent = `Desde: ${cardTypeName} **** ${last4} (Requiere confirmación)`;
                        closeModal(depositOptionsModal);
                        setTimeout(() => {
                            openModal(depositAmountModal);
                            mountStripeElement();
                            showNotification('Por seguridad, confirme los datos de la tarjeta para pagos reales.', 'info');
                        }, 300);
                    });

                    depositSavedCardsList.appendChild(item);
                });
            } else {
                savedCardsSection.classList.add('hidden');
            }
        } catch (error) {
            console.error('Error rendering deposit cards:', error);
        }
    }

    // --- SUBSCRIPTION TIER LOGIC ---
    function checkTierLimit(amount) {
        const tier = localStorage.getItem('user_tier_' + (user ? user.id : 'default')) || 'Free';
        let limit = 1000;
        if (tier === 'Pro') limit = 10000;
        if (tier === 'Ultra') return true;

        const currentVolume = parseFloat(localStorage.getItem('monthly_volume_' + (user ? user.id : 'default'))) || 0;
        if (currentVolume + parseFloat(amount) > limit) {
            showNotification(`Límite de plan ${tier} excedido. Puedes transar hasta ${limit} este mes. (Llevas ${currentVolume.toFixed(2)})`, 'error');
            return false;
        }
        return true;
    }

    function updateTierVolume(amount) {
        let currentVolume = parseFloat(localStorage.getItem('monthly_volume_' + (user ? user.id : 'default'))) || 0;
        localStorage.setItem('monthly_volume_' + (user ? user.id : 'default'), currentVolume + parseFloat(amount));
    }
    // --------------------------------

    depositAmountForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = document.getElementById('depositAmount').value;
        const submitBtn = document.getElementById('submitDepositBtn');
        const btnText = document.getElementById('btnText');
        const btnSpinner = document.getElementById('btnSpinner');

        if (!selectedDepositSource) {
            showNotification('Error: Proceso inválido', 'error');
            return;
        }

        if (!checkTierLimit(amount)) return;

        // Disable button
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnSpinner.style.display = 'inline-block';

        try {
            // 1. Create Payment Intent on Server
            const createResponse = await fetch('/api/create-payment-intent', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                    'Content-Type': 'application/json',
                    'x-user-id': user.id
                },
                body: JSON.stringify({ amount: amount })
            });

            const createData = await createResponse.json();

            if (!createResponse.ok) {
                throw new Error(createData.error || 'Error al iniciar pago');
            }

            // 2. Confirm Card Payment with Stripe (Client-side)
            const result = await stripe.confirmCardPayment(createData.clientSecret, {
                payment_method: {
                    card: cardElement,
                    billing_details: {
                        name: user.name,
                        email: user.email
                    }
                }
            });

            if (result.error) {
                // Show error to your customer (e.g., insufficient funds)
                throw new Error(result.error.message);
            } else {
                // The payment has been processed!
                if (result.paymentIntent.status === 'succeeded') {

                    // 3. Confirm Deposit on Server (Update Balance)
                    const confirmResponse = await fetch('/api/confirm-deposit', {
                        method: 'POST',
                        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                            'Content-Type': 'application/json',
                            'x-user-id': user.id
                        },
                        body: JSON.stringify({ paymentIntentId: result.paymentIntent.id })
                    });

                    const confirmData = await confirmResponse.json();

                    if (confirmResponse.ok) {
                        showNotification(`¡Recarga exitosa de ${amount}!`, 'success');
                        user.balance = confirmData.newBalance;
                        sessionStorage.setItem('user', JSON.stringify(user));
                        balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

                        updateTierVolume(amount); // Update volume
                        closeModal(depositAmountModal);
                        depositAmountForm.reset();
                        cardElement.clear();
                        selectedDepositSource = null;
                        fetchTransactions();
                    } else {
                        throw new Error(confirmData.error || 'Error al confirmar depósito');
                    }
                }
            }
        } catch (error) {
            console.error('Deposit Error:', error);
            const errorDiv = document.getElementById('card-errors');
            errorDiv.textContent = error.message;
            showNotification(error.message, 'error');
        } finally {
            submitBtn.disabled = false;
            btnText.style.display = 'inline-block';
            btnSpinner.style.display = 'none';
        }
    });

    // Send Money Flow
    const sendBtn = document.getElementById('sendBtn');
    const sendUsernameModal = document.getElementById('sendUsernameModal');
    const sendConfirmModal = document.getElementById('sendConfirmModal');
    const sendUsernameForm = document.getElementById('sendUsernameForm');
    const sendAmountForm = document.getElementById('sendAmountForm');
    const recipientUsernameInput = document.getElementById('recipientUsername');
    const sendRecipientLabel = document.getElementById('sendRecipientLabel');
    let selectedRecipient = null;

    function censorName(name) {
        if (!name) return '**';
        const words = name.trim().split(/\s+/);
        const censoredWords = words.map(word => {
            if (word.length <= 2) return '**';
            return word.slice(0, -2) + '**';
        });
        return censoredWords.join(' ');
    }

    if (quickSendBtn) {
        quickSendBtn.addEventListener('click', () => {
            openModal(sendUsernameModal);
        });
    }

    sendUsernameForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = recipientUsernameInput.value.trim();

        if (!username) {
            showNotification('Por favor ingresa un nombre de usuario', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/users/search/${encodeURIComponent(username)}`, {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            const data = await response.json();

            if (response.ok) {
                selectedRecipient = data;
                const censoredName = censorName(data.name);
                sendRecipientLabel.textContent = `Para: ${censoredName} (@${data.username})`;

                closeModal(sendUsernameModal);
                setTimeout(() => {
                    const selectC = document.getElementById('transferBudgetSelectContainer');
                    const select = document.getElementById('transferBudgetSelect');
                    if (selectC && select) {
                        const budgets = JSON.parse(localStorage.getItem('budgets_' + (user ? user.id : 'default'))) || [];
                        if (budgets.length > 0) {
                            selectC.style.display = 'block';
                            select.innerHTML = '<option value="">No (Saldo principal solamente)</option>';
                            budgets.forEach((b, i) => {
                                select.innerHTML += `<option value="${i}">${b.category} (${b.spent.toFixed(2)} / ${b.limit.toFixed(2)})</option>`;
                            });
                        } else {
                            selectC.style.display = 'none';
                            select.value = '';
                        }
                    }
                    openModal(sendConfirmModal);
                }, 300);
                sendUsernameForm.reset();
            } else {
                showNotification(data.error || 'Usuario no encontrado', 'error');
            }
        } catch (error) {
            console.error('Error searching user:', error);
            showNotification('Error al buscar el usuario', 'error');
        }
    });

    sendAmountForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = document.getElementById('sendAmount').value;

        if (!selectedRecipient) {
            showNotification('Error: No se seleccionó destinatario', 'error');
            return;
        }

        if (parseFloat(amount) <= 0) {
            showNotification('El monto debe ser mayor a 0', 'error');
            return;
        }

        if (parseFloat(amount) > user.balance) {
            showNotification(`Saldo insuficiente. Tu saldo: ${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD`, 'error');
            return;
        }

        if (!checkTierLimit(amount)) return;

        try {
            const response = await fetch('/api/wallet/transfer', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    recipientUsername: selectedRecipient.username,
                    amount: amount
                })
            });

            const data = await response.json();

            if (response.ok) {
                showNotification(`¡Enviaste ${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })} USD a ${censorName(selectedRecipient.name)}!`, 'success');
                
                const isBusiness = selectedRecipient.sellerApproved;
                const deduction = parseFloat(amount) + (isBusiness ? (parseFloat(amount) * 0.02) : 0);
                
                if (user.balance !== undefined && !isNaN(user.balance)) {
                    user.balance -= deduction;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
                }

                // Apply to budget if selected
                const select = document.getElementById('transferBudgetSelect');
                if (select && select.value !== "") {
                    const budgetIndex = parseInt(select.value);
                    let budgets = JSON.parse(localStorage.getItem('budgets_' + (user ? user.id : 'default'))) || [];
                    if (budgets[budgetIndex]) {
                        budgets[budgetIndex].spent += parseFloat(amount);
                        localStorage.setItem('budgets_' + (user ? user.id : 'default'), JSON.stringify(budgets));
                        
                        const b = budgets[budgetIndex];
                        const percent = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
                        if (percent >= 100) {
                            setTimeout(() => { showNotification(`¡Alerta! Has excedido tu presupuesto de ${b.category}`, 'error'); }, 1000);
                        } else if (percent >= 80) {
                            setTimeout(() => { showNotification(`Precaución: Estás cerca de tu límite en ${b.category}`, 'info'); }, 1000);
                        }
                        
                        if (typeof renderBudgets === 'function') renderBudgets();
                    }
                }
                
                updateTierVolume(amount); // Update volume
                closeModal(sendConfirmModal);
                sendAmountForm.reset();
                selectedRecipient = null;
                fetchTransactions();
            } else {
                showNotification(data.error || 'Error al realizar la transferencia', 'error');
            }
        } catch (error) {
            console.error('Error transferring:', error);
            showNotification('Error al realizar la transferencia', 'error');
        }
    });

    // Auto-refresh balance
    async function refreshBalance() {
        try {
            const response = await fetch('/api/profile', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            if (response.ok) {
                const userData = await response.json();
                if (userData.balance !== user.balance) {
                    user.balance = userData.balance;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

                    if (typeof updateTotalBalance === 'function' && typeof pocketsData !== 'undefined') {
                        updateTotalBalance(pocketsData);
                    }

                    fetchTransactions();
                }
            }
        } catch (error) {
            console.error('Error refreshing balance:', error);
        }
    }

    setInterval(refreshBalance, 5000);

    // Transaction History
    async function fetchTransactions() {
        try {
            console.log('[DEBUG] Fetching transactions...');
            const response = await fetch('/api/wallet/transactions', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            if (!response.ok) {
                console.error('[DEBUG] Fetch failed:', response.status);
                return;
            }

            let transactions = await response.json();
            console.log('[DEBUG] Transactions received:', transactions);

            transactionsList.innerHTML = '';

            if (transactions.length === 0) {
                transactionsList.innerHTML = '<div class="transaction-empty">No hay movimientos recientes</div>';
                
                // Initialize empty stats
                if (statsIncome) statsIncome.textContent = `+0.00`;
                if (statsExpense) statsExpense.textContent = `-0.00`;
                const savingsPercentEl = document.getElementById('savingsPercent');
                const savingsBar = document.getElementById('savingsBar');
                const savingsAmount = document.getElementById('savingsAmount');
                if (savingsPercentEl) savingsPercentEl.textContent = `0%`;
                if (savingsBar) savingsBar.style.width = `0%`;
                if (savingsAmount) savingsAmount.textContent = `0.00 ahorrado`;
                return;
            }

            transactions.forEach(tx => {
                console.log('[DEBUG] Rendering tx:', tx);
                // ... rest of rendering logic
                const item = document.createElement('div');
                item.className = 'transaction-item';
                item.style.cursor = 'pointer';

                const isPositive = tx.type === 'deposit' || tx.type === 'transfer_in';
                const amountClass = isPositive ? 'positive' : 'negative';
                const sign = isPositive ? '+' : '-';

                // Build transaction summary
                let summary = '';
                if (tx.type === 'deposit') {
                    summary = 'Depósito';
                    if (tx.payment_method) summary += ` - ${tx.payment_method}`;
                } else if (tx.type === 'transfer_out') {
                    summary = 'Transferencia';
                    if (tx.related_user_username) summary += ` - @${tx.related_user_username}`;
                    else if (tx.related_user_name) summary += ` - ${tx.related_user_name}`;
                } else if (tx.type === 'transfer_in') {
                    summary = 'Recibido de';
                    if (tx.related_user_username) summary += ` - @${tx.related_user_username}`;
                    else if (tx.related_user_name) summary += ` - ${tx.related_user_name}`;
                } else {
                    summary = tx.description || 'Movimiento';
                }

                const date = new Date(tx.date);
                const dateStr = date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

                item.innerHTML = `
                    <div class="transaction-info">
                        <div class="transaction-desc">${summary}</div>
                        <div class="transaction-date">${dateStr}</div>
                    </div>
                    <div class="transaction-amount ${amountClass}">
                        ${sign}${Math.abs(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                    </div>
                `;

                item.addEventListener('click', () => showTransactionDetail(tx));
                transactionsList.appendChild(item);
            });

            calculateStats(transactions);

        } catch (error) {
            console.error('Error fetching transactions:', error);
        }
    }

    function calculateStats(transactions) {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let income = 0;
        let expense = 0;

        transactions.forEach(tx => {
            const date = new Date(tx.date);
            // Ensure amount is a number
            const amount = parseFloat(tx.amount);

            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
                if (tx.type === 'deposit' || tx.type === 'transfer_in') {
                    income += amount;
                } else {
                    expense += amount;
                }
            }
        });

        if (statsIncome) statsIncome.textContent = `+${income.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (statsExpense) statsExpense.textContent = `-${Math.abs(expense).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        // Savings section
        const savings = income - expense;
        const savingsPercent = income > 0 ? Math.round((savings / income) * 100) : 0;
        const savingsPercentEl = document.getElementById('savingsPercent');
        const savingsBar = document.getElementById('savingsBar');
        const savingsAmount = document.getElementById('savingsAmount');

        if (savingsPercentEl) savingsPercentEl.textContent = `${Math.max(0, savingsPercent)}%`;
        if (savingsBar) savingsBar.style.width = `${Math.max(0, Math.min(100, savingsPercent))}%`;
        if (savingsAmount) savingsAmount.textContent = `${Math.max(0, savings).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ahorrado`;

    }

    // ==========================================
    // Financial Activity Chart System
    // ==========================================
    let currentChartPeriod = 'month';
    let chartDataPoints = []; // Store for tooltip

    async function fetchFinancialActivity(period) {
        try {
            // Try the dedicated endpoint first
            let response = await fetch(`/api/financial-activity?period=${period}`, {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            let transactions;
            if (response.ok) {
                transactions = await response.json();
            } else {
                // Fallback: fetch all transactions and filter client-side
                response = await fetch('/api/wallet/transactions', {
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
                });
                if (!response.ok) return;
                const allTx = await response.json();
                transactions = filterTransactionsByPeriod(allTx, period);
                // Sort ascending for the chart
                transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
            }

            currentChartPeriod = period;
            updateChart(transactions, period);
        } catch (error) {
            console.error('Error fetching financial activity:', error);
        }
    }

    function filterTransactionsByPeriod(transactions, period) {
        if (period === 'max') return transactions;
        const now = new Date();
        let since;
        switch (period) {
            case 'today':
                since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                break;
            case 'week':
                since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            case 'year':
                since = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
                break;
            default:
                return transactions;
        }
        return transactions.filter(tx => new Date(tx.date) >= since);
    }

    function updateChart(transactions, period) {
        const chartLine = document.getElementById('chartLine');
        const chartArea = document.getElementById('chartArea');
        const chartSvg = document.getElementById('chartSvg');
        if (!chartLine || !chartArea || !chartSvg) return;

        // Remove old labels and dots
        chartSvg.querySelectorAll('.chart-label, .chart-dot').forEach(el => el.remove());

        // Group transactions into buckets based on period
        const buckets = groupTransactions(transactions, period);

        // Build cumulative balance flow
        const data = [];
        let cumulative = 0;
        buckets.forEach(b => {
            cumulative += b.net;
            data.push({ label: b.label, value: cumulative, income: b.income, expense: b.expense });
        });

        if (data.length === 0) {
            chartLine.setAttribute('d', '');
            chartArea.setAttribute('d', '');

            // Show no data message if period is max (indeterminate range)
            if (period === 'max') {
                const noData = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                noData.setAttribute('x', '250');
                noData.setAttribute('y', '90');
                noData.setAttribute('text-anchor', 'middle');
                noData.setAttribute('fill', 'rgba(255,255,255,0.4)');
                noData.setAttribute('font-size', '14');
                noData.setAttribute('class', 'chart-label');
                noData.textContent = 'No hay datos disponibles';
                chartSvg.appendChild(noData);
            }
            return;
        }

        // Chart dimensions
        const width = 500;
        const height = 180;
        const paddingTop = 15;
        const paddingBottom = 30;
        const paddingLeft = 15;
        const paddingRight = 15;
        const chartH = height - paddingTop - paddingBottom;
        const chartW = width - paddingLeft - paddingRight;

        const values = data.map(d => d.value);
        let minVal = Math.min(...values);
        let maxVal = Math.max(...values);

        // Ensure scale has some range if all values are equal (e.g. flat 0)
        if (maxVal === minVal) {
            maxVal += 100;
            minVal -= 100;
        }

        const range = maxVal - minVal;

        const stepX = data.length > 1 ? chartW / (data.length - 1) : chartW;

        const points = data.map((d, i) => {
            const x = paddingLeft + (data.length > 1 ? i * stepX : chartW / 2);
            // Invert Y axis: 0 at bottom, 1 at top
            const y = paddingTop + chartH - ((d.value - minVal) / range) * chartH;
            return { x, y, ...d };
        });

        chartDataPoints = points;

        // Build smooth curve path
        let linePath;
        if (points.length === 1) {
            linePath = `M${points[0].x - 20},${points[0].y} L${points[0].x + 20},${points[0].y}`;
        } else {
            linePath = `M${points[0].x},${points[0].y}`;
            for (let i = 0; i < points.length - 1; i++) {
                const cp1x = (points[i].x + points[i + 1].x) / 2;
                const cp1y = points[i].y;
                const cp2x = cp1x;
                const cp2y = points[i + 1].y;
                linePath += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${points[i + 1].x},${points[i + 1].y}`;
            }
        }

        const lastX = points[points.length - 1].x;
        const firstX = points[0].x;
        const areaPath = `${linePath} L${lastX},${height - paddingBottom} L${firstX},${height - paddingBottom} Z`;

        chartLine.setAttribute('d', linePath);
        chartArea.setAttribute('d', areaPath);

        // Add X-axis labels
        const labelInterval = Math.max(1, Math.floor(points.length / 7));
        points.forEach((p, i) => {
            if (i % labelInterval === 0 || i === points.length - 1) {
                const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                text.setAttribute('x', p.x);
                text.setAttribute('y', height - 8);
                text.setAttribute('text-anchor', 'middle');
                text.setAttribute('class', 'chart-label');
                text.textContent = p.label;
                chartSvg.appendChild(text);
            }
        });

        // Add interactive dots
        points.forEach((p, i) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', p.x);
            circle.setAttribute('cy', p.y);
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', '#8b5cf6');
            circle.setAttribute('stroke', '#1a1a2e');
            circle.setAttribute('stroke-width', '2');
            circle.setAttribute('class', 'chart-dot');
            circle.style.opacity = '0';
            circle.style.transition = 'opacity 0.2s';
            circle.style.cursor = 'pointer';
            circle.style.pointerEvents = 'all';

            circle.addEventListener('mouseenter', () => {
                circle.style.opacity = '1';
                circle.setAttribute('r', '6');
                showChartTooltip(p, chartSvg);
            });
            circle.addEventListener('mouseleave', () => {
                circle.style.opacity = '0';
                circle.setAttribute('r', '4');
                hideChartTooltip();
            });

            chartSvg.appendChild(circle);
        });
    }

    function groupTransactions(transactions, period) {
        const buckets = new Map();
        const now = new Date();

        // Initialize buckets based on period
        if (period === 'today') {
            const currentHour = now.getHours();
            for (let i = 0; i <= currentHour; i++) {
                buckets.set(i, { label: `${i}:00`, income: 0, expense: 0, net: 0 });
            }
        } else if (period === 'week') {
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                const key = d.toISOString().slice(0, 10);
                const label = `${d.getDate()}/${d.getMonth() + 1}`;
                buckets.set(key, { label, income: 0, expense: 0, net: 0 });
            }
        } else if (period === 'month') {
            for (let i = 29; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                const key = d.toISOString().slice(0, 10);
                const label = `${d.getDate()}/${d.getMonth() + 1}`;
                buckets.set(key, { label, income: 0, expense: 0, net: 0 });
            }
        } else if (period === 'year') {
            for (let i = 11; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${d.getMonth()}`;
                const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
                const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
                buckets.set(key, { label, income: 0, expense: 0, net: 0 });
            }
        }

        // Fill with transaction data
        transactions.forEach(tx => {
            const date = new Date(tx.date);
            const amount = parseFloat(tx.amount);
            const isIncome = tx.type === 'deposit' || tx.type === 'transfer_in';
            let key;

            switch (period) {
                case 'today':
                    if (date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) {
                        key = date.getHours();
                    }
                    break;
                case 'week':
                case 'month':
                    key = date.toISOString().slice(0, 10);
                    break;
                case 'year':
                case 'max':
                    key = `${date.getFullYear()}-${date.getMonth()}`;
                    break;
            }

            if (key !== undefined) {
                if (!buckets.has(key)) {
                    // For max or unexpected keys, create them
                    let label = key;
                    if (period === 'max' || period === 'year') {
                        const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
                        label = `${monthNames[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`;
                    } else if (typeof key === 'number') {
                        label = `${key}:00`;
                    }
                    buckets.set(key, { label, income: 0, expense: 0, net: 0 });
                }

                const b = buckets.get(key);
                if (isIncome) {
                    b.income += amount;
                    b.net += amount;
                } else {
                    b.expense += amount;
                    b.net -= amount;
                }
            }
        });

        // Sort by key
        const sorted = [...buckets.entries()].sort((a, b) => {
            if (period === 'max') {
                // custom sort for YYYY-M strings
                const partsA = a[0].split('-');
                const partsB = b[0].split('-');
                if (partsA.length === 2 && partsB.length === 2) {
                    const dateA = new Date(parseInt(partsA[0]), parseInt(partsA[1]));
                    const dateB = new Date(parseInt(partsB[0]), parseInt(partsB[1]));
                    return dateA - dateB;
                }
            }
            if (typeof a[0] === 'number') return a[0] - b[0];
            return String(a[0]).localeCompare(String(b[0]));
        });

        return sorted.map(([_, v]) => v);
    }

    function showChartTooltip(point, svgEl) {
        const tooltip = document.getElementById('chartTooltip');
        if (!tooltip) return;

        const sign = point.value >= 0 ? '+' : '';
        tooltip.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 2px;">${point.label}</div>
            <div style="color: #c4b5fd;">${sign}${point.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div style="font-size: 0.7rem; color: rgba(255,255,255,0.5); margin-top: 2px;">↑ ${point.income.toLocaleString('en-US', { minimumFractionDigits: 2 })} &nbsp; ↓ ${point.expense.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        `;

        // Position tooltip near the point
        const container = svgEl.closest('.chart-container');
        const svgRect = svgEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const scaleX = svgRect.width / 500;
        const scaleY = svgRect.height / 180;

        let left = (point.x * scaleX) + (svgRect.left - containerRect.left) - 60;
        let top = (point.y * scaleY) + (svgRect.top - containerRect.top) - 75;

        // Keep tooltip within container bounds
        left = Math.max(5, Math.min(left, containerRect.width - 150));
        top = Math.max(5, top);

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
        tooltip.style.display = 'block';
    }

    function hideChartTooltip() {
        const tooltip = document.getElementById('chartTooltip');
        if (tooltip) tooltip.style.display = 'none';
    }

    // Chart Filter Buttons
    const chartFilters = document.getElementById('chartFilters');
    if (chartFilters) {
        chartFilters.addEventListener('click', (e) => {
            const btn = e.target.closest('.chart-filter-btn');
            if (!btn) return;

            const period = btn.dataset.period;
            chartFilters.querySelectorAll('.chart-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            fetchFinancialActivity(period);
        });
    }



    // View All History Logic
    const viewAllBtn = document.getElementById('viewAllHistoryBtn');
    const historyModal = document.getElementById('historyModal');
    const fullHistoryList = document.getElementById('fullHistoryList');
    const filterHistoryBtn = document.getElementById('filterHistoryBtn');
    const historyDateStart = document.getElementById('historyDateStart');
    const historyDateEnd = document.getElementById('historyDateEnd');

    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', () => {
            openModal(historyModal);
            loadFullHistory();
        });
    }

    if (filterHistoryBtn) {
        filterHistoryBtn.addEventListener('click', loadFullHistory);
    }

    async function loadFullHistory() {
        try {
            const response = await fetch('/api/wallet/transactions', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });
            let transactions = await response.json();

            // Filter
            const startStr = historyDateStart.value;
            const endStr = historyDateEnd.value;

            if (startStr) {
                const startDate = new Date(startStr);
                startDate.setHours(0, 0, 0, 0);
                transactions = transactions.filter(t => new Date(t.date) >= startDate);
            }
            if (endStr) {
                const endDate = new Date(endStr);
                endDate.setHours(23, 59, 59, 999);
                transactions = transactions.filter(t => new Date(t.date) <= endDate);
            }

            renderHistoryList(transactions);

        } catch (error) {
            console.error('Error loading history:', error);
        }
    }

    function renderHistoryList(transactions) {
        fullHistoryList.innerHTML = '';
        if (transactions.length === 0) {
            fullHistoryList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">No se encontraron movimientos.</p>';
            return;
        }

        transactions.forEach(tx => {
            const item = document.createElement('div');
            item.className = 'transaction-item';
            item.style.cursor = 'pointer';

            // Reuse logic from main dashboard or simplify
            const isPositive = tx.type === 'deposit' || tx.type === 'transfer_in';
            const amountClass = isPositive ? 'positive' : 'negative';
            const sign = isPositive ? '+' : '-';
            const dateStr = new Date(tx.date).toLocaleDateString();

            item.innerHTML = `
                <div class="transaction-info">
                    <div class="transaction-desc">${tx.description || 'Movimiento'}</div>
                    <div class="transaction-date">${dateStr}</div>
                </div>
                <div class="transaction-amount ${amountClass}">
                    ${sign}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
            `;
            item.addEventListener('click', () => showTransactionDetail(tx));
            fullHistoryList.appendChild(item);
        });
    }

    function showTransactionDetail(tx) {
        const modal = document.getElementById('transactionDetailModal');
        const content = document.getElementById('transactionDetailContent');

        if (!modal || !content) return;

        const isPositive = tx.type === 'deposit' || tx.type === 'transfer_in';
        const amountClass = isPositive ? 'positive' : 'negative';
        const sign = isPositive ? '+' : '-';

        let typeLabel = '';
        if (tx.type === 'deposit') typeLabel = 'Depósito';
        else if (tx.type === 'transfer_out') typeLabel = 'Transferencia Enviada';
        else if (tx.type === 'transfer_in') typeLabel = 'Transferencia Recibida';

        const date = new Date(tx.date);
        const dateStr = date.toLocaleDateString('es-CO', {
            day: 'numeric', month: 'long', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });

        let detailHTML = `
            <div style="padding: 1rem; background: var(--glass-bg); border-radius: var(--radius-sm); border: 1px solid var(--glass-border);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Tipo</div>
                    <div style="font-weight: 600;">${typeLabel}</div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Monto</div>
                    <div style="font-weight: 700; font-size: 1.5rem;" class="transaction-amount ${amountClass}">
                        ${sign}${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                    </div>
                </div>
        `;

        if (tx.transaction_reference) {
            detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Referencia</div>
                    <div style="font-family: monospace; font-size: 0.9rem;">${tx.transaction_reference}</div>
                </div>
            `;
        }

        if (tx.type === 'deposit' && tx.payment_method) {
            detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Método de Pago</div>
                    <div>${tx.payment_method}</div>
                </div>
            `;
        }

        if (tx.type === 'deposit' && tx.card_last4) {
            detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Tarjeta</div>
                    <div>**** **** **** ${tx.card_last4}</div>
                </div>
            `;
        }

        if ((tx.type === 'transfer_out' || tx.type === 'transfer_in') && tx.related_user_name) {
            const label = tx.type === 'transfer_out' ? 'Destinatario' : 'Remitente';
            detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">${label}</div>
                    <div>${tx.related_user_name}</div>
                </div>
            `;
        }

        if ((tx.type === 'transfer_out' || tx.type === 'transfer_in') && tx.related_user_username) {
            detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Usuario</div>
                    <div>@${tx.related_user_username}</div>
                </div>
            `;
        }

        detailHTML += `
                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">Fecha y Hora</div>
                    <div style="font-size: 0.9rem;">${dateStr}</div>
                </div>
            </div>
        `;

        content.innerHTML = detailHTML;
        openModal(modal);
    }


    // ==========================================
    // POCKETS SYSTEM (Server-Side)
    // ==========================================
    const pocketsList = document.getElementById('pocketsList');
    const newPocketBtn = document.getElementById('newPocketBtn');
    const createPocketModal = document.getElementById('createPocketModal');
    const createPocketForm = document.getElementById('createPocketForm');
    const pocketOptionsModal = document.getElementById('pocketOptionsModal');
    const pocketLogicModal = document.getElementById('pocketLogicModal');
    const pocketLogicForm = document.getElementById('pocketLogicForm');
    const totalBalanceDisplay = document.getElementById('totalBalanceDisplay');

    let pocketsData = [];
    let currentPocketId = null; // Store ID, not index
    let currentPocketAction = null; // 'add' or 'withdraw'

    if (newPocketBtn) {
        newPocketBtn.addEventListener('click', () => {
            openModal(createPocketModal);
        });
    }

    createPocketForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('pocketName').value.trim();
        const initialAmount = parseFloat(document.getElementById('pocketInitialAmount').value) || 0;

        if (!name) {
            showNotification('El nombre es obligatorio', 'error');
            return;
        }

        if (initialAmount < 0) {
            showNotification('La cantidad no puede ser negativa', 'error');
            return;
        }

        if (initialAmount > user.balance) {
            showNotification(`Saldo insuficiente. Tienes ${user.balance.toFixed(2)}`, 'error');
            return;
        }

        try {
            const response = await fetch('/api/pockets', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                    'Content-Type': 'application/json',
                    'x-user-id': user.id
                },
                body: JSON.stringify({ name, initialAmount })
            });

            const data = await response.json();

            if (response.ok) {
                user.balance = data.newBalance;
                updateUserLocalAndUI(data.newBalance); // Sync main balance
                closeModal(createPocketModal);
                createPocketForm.reset();
                showNotification('¡Bolsillo creado exitosamente!', 'success');
                fetchPockets(); // Reload pockets
            } else {
                showNotification(data.error || 'Error al crear bolsillo', 'error');
            }
        } catch (error) {
            console.error('Error creating pocket:', error);
            showNotification('Error de conexión', 'error');
        }
    });

    async function fetchPockets() {
        if (!pocketsList) return;

        try {
            const response = await fetch('/api/pockets', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
            });

            if (response.ok) {
                pocketsData = await response.json();
                renderPockets(pocketsData);
                updateTotalBalance(pocketsData);
            }
        } catch (error) {
            console.error('Error fetching pockets:', error);
        }
    }

    function renderPockets(pockets) {
        pocketsList.innerHTML = '';

        if (!pockets || pockets.length === 0) {
            pocketsList.innerHTML = '<div class="pocket-empty-state">No tienes bolsillos activos</div>';
            return;
        }

        pockets.slice(0, 2).forEach(pocket => {
            const card = document.createElement('div');
            card.className = 'glass-panel'; card.style.padding = '1.5rem'; card.style.marginBottom = '1rem';
            card.innerHTML = `
                <div>
                    <div class="pocket-name" style="font-size:1.2rem; font-weight:600; margin-bottom:0.25rem;">${pocket.name}</div>
                    <div style="font-size: 0.8rem; opacity: 0.7;">Creado: ${pocket.created_at && !isNaN(new Date(pocket.created_at)) ? new Date(pocket.created_at).toLocaleDateString() : 'Activo'}</div>
                </div>
                <div class="pocket-balance" style="font-size:2rem; font-weight:300; background:var(--speed-gradient); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${pocket.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</div>
            `;
            // Store full pocket object in dataset or look up by ID later
            card.dataset.id = pocket.id;
            card.addEventListener('click', () => openPocketOptions(pocket.id));
            pocketsList.appendChild(card);
        });
    }

    const viewAllPocketsBtn = document.getElementById('viewAllPocketsBtn');
    const allPocketsModal = document.getElementById('allPocketsModal');
    const allPocketsContainer = document.getElementById('allPocketsContainer');

    function renderAllPockets() {
        if (!allPocketsContainer) return;
        allPocketsContainer.innerHTML = '';
        if (!pocketsData || pocketsData.length === 0) {
            allPocketsContainer.innerHTML = '<div class="pocket-empty-state">No tienes bolsillos activos</div>';
            return;
        }

        pocketsData.forEach(pocket => {
            const card = document.createElement('div');
            card.className = 'glass-panel'; card.style.padding = '1.5rem'; card.style.marginBottom = '1rem';
            card.innerHTML = `
                <div>
                    <div class="pocket-name" style="font-size:1.2rem; font-weight:600; margin-bottom:0.25rem;">${pocket.name}</div>
                    <div style="font-size: 0.8rem; opacity: 0.7;">Creado: ${pocket.created_at && !isNaN(new Date(pocket.created_at)) ? new Date(pocket.created_at).toLocaleDateString() : 'Activo'}</div>
                </div>
                <div class="pocket-balance" style="font-size:2rem; font-weight:300; background:var(--speed-gradient); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${pocket.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</div>
            `;
            card.dataset.id = pocket.id;
            card.addEventListener('click', () => {
                closeModal(allPocketsModal);
                openPocketOptions(pocket.id);
            });
            allPocketsContainer.appendChild(card);
        });
    }

    if (viewAllPocketsBtn) {
        viewAllPocketsBtn.addEventListener('click', () => {
            renderAllPockets();
            if (allPocketsModal) openModal(allPocketsModal);
        });
    }

    function openPocketOptions(id) {
        currentPocketId = id;
        const pocket = pocketsData.find(p => p.id === id);
        if (!pocket) return;

        document.getElementById('selectedPocketName').textContent = pocket.name;
        document.getElementById('selectedPocketBalance').textContent = `${pocket.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        openModal(pocketOptionsModal);
    }

    // Options Buttons
    const pocketAddMoneyBtn = document.getElementById('pocketAddMoneyBtn');
    const pocketWithdrawBtn = document.getElementById('pocketWithdrawBtn');
    const pocketDeleteBtn = document.getElementById('pocketDeleteBtn');

    if (pocketAddMoneyBtn) {
        pocketAddMoneyBtn.addEventListener('click', () => {
            currentPocketAction = 'add';
            setupLogicModal('Agregar dinero', `Saldo disponible: ${user.balance.toFixed(2)}`);
        });
    }

    if (pocketWithdrawBtn) {
        pocketWithdrawBtn.addEventListener('click', () => {
            currentPocketAction = 'withdraw';
            const pocket = pocketsData.find(p => p.id === currentPocketId);
            setupLogicModal('Sacar dinero', `Saldo en bolsillo: ${pocket.balance.toFixed(2)}`);
        });
    }

    if (pocketDeleteBtn) {
        pocketDeleteBtn.addEventListener('click', async () => {
            const pocket = pocketsData.find(p => p.id === currentPocketId);
            if (!pocket) return;

            if (confirm(`¿Estás seguro de eliminar "${pocket.name}"? El dinero (${pocket.balance.toFixed(2)}) volverá a tu balance principal.`)) {
                try {
                    const response = await fetch(`/api/pockets/${pocket.id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': user.id }
                    });

                    const data = await response.json();

                    if (response.ok) {
                        user.balance = data.newMainBalance;
                        updateUserLocalAndUI(data.newMainBalance);
                        closeModal(pocketOptionsModal);
                        showNotification('Bolsillo eliminado y dinero reembolsado', 'success');
                        fetchPockets();
                    } else {
                        showNotification(data.error || 'Error al eliminar bolsillo', 'error');
                    }
                } catch (error) {
                    console.error('Error deleting pocket:', error);
                    showNotification('Error de conexión', 'error');
                }
            }
        });
    }

    function setupLogicModal(title, subtitle) {
        closeModal(pocketOptionsModal);
        setTimeout(() => {
            document.getElementById('pocketLogicTitle').textContent = title;
            document.getElementById('pocketLogicSubtitle').textContent = subtitle;
            document.getElementById('pocketLogicAmount').value = '';
            openModal(pocketLogicModal);
        }, 300);
    }

    pocketLogicForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('pocketLogicAmount').value);

        if (isNaN(amount) || amount <= 0) {
            showNotification('Ingresa una cantidad válida', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/pockets/${currentPocketId}/transaction`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                    'Content-Type': 'application/json',
                    'x-user-id': user.id
                },
                body: JSON.stringify({ type: currentPocketAction, amount })
            });

            const data = await response.json();

            if (response.ok) {
                user.balance = data.newMainBalance;
                updateUserLocalAndUI(data.newMainBalance);

                showNotification(`Transacción exitosa`, 'success');
                closeModal(pocketLogicModal);
                fetchPockets(); // Refresh UI

                // Re-open options if needed, or just close
                // setTimeout(() => openPocketOptions(currentPocketId), 300); 
                // Better to just refresh the view
            } else {
                showNotification(data.error || 'Error en la transacción', 'error');
            }
        } catch (error) {
            console.error('Error in pocket transaction:', error);
            showNotification('Error de conexión', 'error');
        }
    });

    function updateUserLocalAndUI(newBalance) {
        user.balance = newBalance;
        sessionStorage.setItem('user', JSON.stringify(user));
        balanceDisplay.textContent = `${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
    }

    function updateTotalBalance(pockets) {
        if (!totalBalanceDisplay) return;

        const totalPockets = pockets.reduce((sum, p) => sum + p.balance, 0);
        const total = user.balance + totalPockets;

        totalBalanceDisplay.textContent = `Total: ${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    // Initial Render
    fetchPockets();

    // Theme: Dark mode only (no toggle)

    // ==========================================
    // SAVINGS SYSTEM (Metas de Ahorro)
    // ==========================================
    const newSavingsBtn = document.getElementById('newSavingsBtn');
    const newSavingsModal = document.getElementById('newSavingsModal');
    const savingsContributeModal = document.getElementById('savingsContributeModal');
    const savingsWithdrawModal = document.getElementById('savingsWithdrawModal');
    const newSavingsForm = document.getElementById('newSavingsForm');
    const savingsContributeForm = document.getElementById('savingsContributeForm');
    const savingsWithdrawForm = document.getElementById('savingsWithdrawForm');
    const deleteSavingsBtn = document.getElementById('deleteSavingsBtn');
    const savingsGrid = document.getElementById('savingsGrid');

    let savingsData = [];

    async function fetchSavingsGoals() {
        if (!savingsGrid) return;
        try {
            const response = await fetch('/api/savings', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
            });
            if (response.ok) {
                savingsData = await response.json();
                renderSavingsGoals();
            }
        } catch (err) {
            console.error('Error fetching savings goals:', err);
        }
    }

    function renderSavingsGoals() {
        if (!savingsGrid) return;
        savingsGrid.innerHTML = '';
        if (savingsData.length === 0) {
            savingsGrid.innerHTML = '<div id="emptySavingsState" class="pocket-empty-state">No tienes metas de ahorro activas</div>';
            return;
        }

        savingsData.forEach(goal => {
            const percent = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
            const div = document.createElement('div');
            div.className = 'glass-panel';
            div.style.padding = '1.5rem';
            div.style.marginBottom = '1rem';
            div.style.position = 'relative';
            div.innerHTML = `
                <div class="pocket-icon" style="background: rgba(139, 92, 246, 0.1); color: var(--grad-violet);"></div>
                <div class="pocket-details" style="flex:1;">
                    <h3 class="pocket-name" style="font-size:1.2rem; font-weight:600; margin-bottom:0.25rem;">${goal.name}</h3>
                    <p style="font-size:0.9rem;color:var(--text-muted);margin:0;">Objetivo: ${goal.targetAmount.toFixed(2)} USD</p>
                    <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:1rem;">Ahorrado: ${goal.currentAmount.toFixed(2)} USD (${percent.toFixed(1)}%)</p>
                </div>
                <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.5rem;" class="savings-actions">
                    <button class="budget-sim-btn btn btn-outline btn-sm contribute-btn" style="padding:0.2rem 0.5rem; font-size:0.75rem;" data-id="${goal.id}">Aportar</button>
                    <button class="budget-sim-btn btn btn-outline btn-sm withdraw-btn" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:var(--text-muted); color:var(--text-muted);" data-id="${goal.id}">Retirar</button>
                    <button class="budget-sim-btn btn btn-outline btn-sm delete-btn" style="padding:0.2rem 0.5rem; font-size:0.75rem; border-color:#ef4444; color:#ef4444;" data-id="${goal.id}">Eliminar</button>
                </div>
                <div style="position:absolute; bottom:0; left:0; width:100%; height:4px; background:rgba(255,255,255,0.05); border-radius:0 0 12px 12px; overflow:hidden;">
                    <div style="width:${percent}%; height:100%; background:var(--grad-violet); transition: width 0.3s ease;"></div>
                </div>
            `;
            
            div.querySelector('.contribute-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                document.getElementById('savingsContributeLabel').textContent = goal.name;
                document.getElementById('savingsContributeId').value = goal.id;
                document.getElementById('savingsContributeAmount').value = '';
                if(savingsContributeModal) {
                    savingsContributeModal.classList.remove('hidden');
                    savingsContributeModal.classList.add('active');
                }
            });
            
            div.querySelector('.withdraw-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                document.getElementById('savingsWithdrawLabel').textContent = goal.name;
                document.getElementById('savingsWithdrawId').value = goal.id;
                document.getElementById('savingsWithdrawAmount').value = '';
                if(savingsWithdrawModal) {
                    savingsWithdrawModal.classList.remove('hidden');
                    savingsWithdrawModal.classList.add('active');
                }
            });

            div.querySelector('.delete-btn').addEventListener('click', async (e) => {
                e.stopPropagation();
                if(confirm('¿Seguro que quieres eliminar esta meta? Los fondos se devolverán a tu cuenta.')){
                    try {
                        const response = await fetch(`/api/savings/${goal.id}`, {
                            method: 'DELETE',
                            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
                        });
                        if (response.ok) {
                            showNotification('Meta eliminada', 'info');
                            if (user && user.balance !== undefined) {
                                updateUserLocalAndUI(user.balance + goal.currentAmount);
                            }
                            fetchSavingsGoals();
                        } else {
                            showNotification('Error al eliminar', 'error');
                        }
                    } catch (err) {
                        console.error(err);
                        showNotification('Error de conexión', 'error');
                    }
                }
            });
            
            savingsGrid.appendChild(div);
        });
    }

    if (newSavingsBtn) {
        newSavingsBtn.addEventListener('click', () => {
            if (newSavingsModal) {
                newSavingsForm.reset();
                newSavingsModal.classList.remove('hidden');
                newSavingsModal.classList.add('active');
            }
        });
    }

    if (newSavingsForm) {
        newSavingsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('savingsName').value.trim();
            const targetAmount = parseFloat(document.getElementById('savingsTargetAmount').value);
            const deadline = document.getElementById('savingsDeadline').value;
            
            try {
                const response = await fetch('/api/savings', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, targetAmount, deadline: deadline || null })
                });
                if (response.ok) {
                    showNotification('Meta de ahorro creada', 'success');
                    newSavingsForm.reset();
                    if(newSavingsModal) {
                        newSavingsModal.classList.remove('active');
                        setTimeout(() => newSavingsModal.classList.add('hidden'), 300);
                    }
                    fetchSavingsGoals();
                } else {
                    const data = await response.json();
                    showNotification(data.error || 'Error al crear meta', 'error');
                }
            } catch (err) {
                console.error(err);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    if (savingsContributeForm) {
        savingsContributeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('savingsContributeId').value;
            const amount = parseFloat(document.getElementById('savingsContributeAmount').value);
            
            try {
                const response = await fetch(`/api/savings/${id}/contribute`, {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: amount })
                });
                if (response.ok) {
                    showNotification('Aporte realizado con éxito', 'success');
                    if(savingsContributeModal) {
                        savingsContributeModal.classList.remove('active');
                        setTimeout(() => savingsContributeModal.classList.add('hidden'), 300);
                    }
                    if (user && user.balance !== undefined) {
                        updateUserLocalAndUI(user.balance - amount);
                    }
                    fetchSavingsGoals();
                } else {
                    const data = await response.json();
                    showNotification(data.error || 'Error al aportar', 'error');
                }
            } catch (err) {
                console.error(err);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    if (savingsWithdrawForm) {
        savingsWithdrawForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('savingsWithdrawId').value;
            const amount = parseFloat(document.getElementById('savingsWithdrawAmount').value);
            
            try {
                const response = await fetch(`/api/savings/${id}/withdraw`, {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: amount })
                });
                if (response.ok) {
                    showNotification('Retiro realizado con éxito', 'success');
                    if(savingsWithdrawModal) {
                        savingsWithdrawModal.classList.remove('active');
                        setTimeout(() => savingsWithdrawModal.classList.add('hidden'), 300);
                    }
                    if (user && user.balance !== undefined) {
                        updateUserLocalAndUI(user.balance + amount);
                    }
                    fetchSavingsGoals();
                } else {
                    const data = await response.json();
                    showNotification(data.error || 'Error al retirar', 'error');
                }
            } catch (err) {
                console.error(err);
                showNotification('Error de conexión', 'error');
            }
        });
    }

    // Initialize Savings Goals
    fetchSavingsGoals();

    // ==========================================
    // BUDGET SYSTEM (Presupuestos)
    // ==========================================
    const newBudgetBtn = document.getElementById('newBudgetBtn');
    const createBudgetForm = document.getElementById('createBudgetForm');
    const budgetGrid = document.getElementById('budgetGrid');
    
    // Load budgets from local storage per user
    let userBudgets = JSON.parse(localStorage.getItem('budgets_' + (user ? user.id : 'default'))) || [];

    function checkBudgetAlerts(b) {
        const spent = b.spent || 0;
        const limit = b.limit || 0;
        if (limit === 0) return;
        
        const percent = (spent / limit) * 100;
        
        if (percent >= 100) {
            showNotification(`¡Alerta! Has excedido tu presupuesto de ${b.category} (${spent.toFixed(2)} USD / ${limit.toFixed(2)} USD)`, 'error');
        } else if (percent >= 80) {
            showNotification(`Precaución: Estás cerca de tu límite en ${b.category} (${spent.toFixed(2)} USD / ${limit.toFixed(2)} USD)`, 'info');
        }
    }

    function renderBudgets() {
        if (!budgetGrid) return;
        budgetGrid.innerHTML = '';
        
        if (userBudgets.length === 0) {
            budgetGrid.innerHTML = '<div id="emptyBudgetState" class="pocket-empty-state">No tienes presupuestos configurados</div>';
            return;
        }

        userBudgets.forEach((b, index) => {
            const spent = b.spent || 0;
            const limit = b.limit || 0;
            const percent = limit > 0 ? Math.min(100, (spent / limit) * 100) : 0;
            let bgColor = 'var(--primary-color)';
            if (percent >= 80) bgColor = '#facc15'; // yellow
            if (percent >= 100) bgColor = '#ef4444'; // red

            const div = document.createElement('div');
            div.className = 'glass-panel'; div.style.padding = '1.5rem'; div.style.marginBottom = '1rem';
            div.style.position = 'relative';
            div.innerHTML = `
                <div class="pocket-icon" style="background: rgba(0, 240, 255, 0.1); color: var(--primary-color);"></div>
                <div class="pocket-details" style="flex:1;">
                    <h3 class="pocket-name" style="font-size:1.2rem; font-weight:600; margin-bottom:0.25rem;">${b.category}</h3>
                    <p style="font-size:0.9rem;color:var(--text-muted);margin:0;">Límite: ${parseFloat(limit).toFixed(2)} USD</p>
                    <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:1rem;">Gastado: ${parseFloat(spent).toFixed(2)} USD</p>
                </div>
                <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.5rem;">
                    <button class="budget-del-btn" style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; font-size:1.2rem; line-height:1;" title="Eliminar Presupuesto">&times;</button>
                    <button class="budget-sim-btn btn btn-outline btn-sm" style="padding:0.2rem 0.5rem; font-size:0.75rem;" title="Simular Gasto para Presentación">+ Gasto</button>
                </div>
                <div style="position:absolute; bottom:0; left:0; width:100%; height:4px; background:rgba(255,255,255,0.05); border-radius:0 0 12px 12px; overflow:hidden;">
                    <div style="width:${percent}%; height:100%; background:${bgColor}; transition: width 0.3s ease;"></div>
                </div>
            `;
            
            div.querySelector('.budget-del-btn').addEventListener('click', (e) => { e.stopPropagation(); deleteBudget(index); });
            div.querySelector('.budget-sim-btn').addEventListener('click', (e) => { e.stopPropagation(); simulateBudgetExpense(index); });
            
            budgetGrid.appendChild(div);
        });
    }

    function deleteBudget(index) {
        const b = userBudgets[index];
        document.getElementById('budgetDeleteLabel').textContent = b.category;
        document.getElementById('budgetDeleteIndex').value = index;
        if (budgetDeleteModal) {
            budgetDeleteModal.classList.remove('hidden');
            budgetDeleteModal.classList.add('active');
        }
    }

    const confirmBudgetDeleteBtn = document.getElementById('confirmBudgetDeleteBtn');
    if (confirmBudgetDeleteBtn) {
        confirmBudgetDeleteBtn.addEventListener('click', () => {
            const index = document.getElementById('budgetDeleteIndex').value;
            userBudgets.splice(index, 1);
            localStorage.setItem('budgets_' + (user ? user.id : 'default'), JSON.stringify(userBudgets));
            renderBudgets();
            showNotification('Presupuesto eliminado', 'info');
            
            if (budgetDeleteModal) {
                budgetDeleteModal.classList.remove('active');
                setTimeout(() => budgetDeleteModal.classList.add('hidden'), 300);
            }
        });
    }

    function simulateBudgetExpense(index) {
        const b = userBudgets[index];
        document.getElementById('budgetExpenseLabel').textContent = b.category;
        document.getElementById('budgetExpenseAmount').value = '';
        document.getElementById('budgetExpenseIndex').value = index;
        
        if (budgetExpenseModal) {
            budgetExpenseModal.classList.remove('hidden');
            budgetExpenseModal.classList.add('active');
        }
    }
    
    const budgetExpenseForm = document.getElementById('budgetExpenseForm');
    if (budgetExpenseForm) {
        budgetExpenseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const index = document.getElementById('budgetExpenseIndex').value;
            const amount = parseFloat(document.getElementById('budgetExpenseAmount').value);
            
            if (isNaN(amount) || amount <= 0) {
                showNotification('Monto inválido', 'error');
                return;
            }

            const b = userBudgets[index];
            b.spent += amount;
            
            localStorage.setItem('budgets_' + (user ? user.id : 'default'), JSON.stringify(userBudgets));
            renderBudgets();
            checkBudgetAlerts(b);
            
            if (budgetExpenseModal) {
                budgetExpenseModal.classList.remove('active');
                setTimeout(() => budgetExpenseModal.classList.add('hidden'), 300);
            }
        });
    }

    if (newBudgetBtn) {
        newBudgetBtn.addEventListener('click', () => {
            if (createBudgetModal) {
                createBudgetModal.classList.remove('hidden');
                createBudgetModal.classList.add('active');
            }
        });
    }

    if (createBudgetForm) {
        createBudgetForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const cat = document.getElementById('budgetCategory').value.trim();
            const limit = parseFloat(document.getElementById('budgetLimit').value);
            
            if (!cat || isNaN(limit) || limit <= 0) return;

            userBudgets.push({ category: cat, limit: limit, spent: 0 });
            localStorage.setItem('budgets_' + (user ? user.id : 'default'), JSON.stringify(userBudgets));
            
            showNotification('Presupuesto creado con éxito', 'success');
            renderBudgets();
            createBudgetForm.reset();
            createBudgetModal.classList.remove('active');
            setTimeout(() => createBudgetModal.classList.add('hidden'), 300);
        });
    }

    // Render on load
    renderBudgets();

    // ==========================================
    // SUPPORT SYSTEM
    // ==========================================
    const supportToggleBtn = document.getElementById('supportToggleBtn');
    const supportBox = document.getElementById('supportBox');
    const supportForm = document.getElementById('supportForm');

    if (supportToggleBtn && supportBox) {
        supportToggleBtn.addEventListener('click', () => {
            supportBox.classList.toggle('active');
            // Change icon
            supportToggleBtn.textContent = supportBox.classList.contains('active') ? 'ï¸' : 'AI';
        });
    }

    if (supportForm) {
        supportForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const subject = document.getElementById('supportSubject').value;
            const message = document.getElementById('supportMessage').value;
            const btn = supportForm.querySelector('button');
            const originalText = btn.textContent;

            btn.disabled = true;
            btn.textContent = 'Enviando...';

            try {
                const response = await fetch('/api/support', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                        'Content-Type': 'application/json',
                        'x-user-id': user.id
                    },
                    body: JSON.stringify({ subject, message })
                });

                if (response.ok) {
                    showNotification('Ticket enviado. Revisaremos tu caso.', 'success');
                    supportForm.reset();
                    supportBox.classList.remove('active');
                    if (supportToggleBtn) supportToggleBtn.textContent = 'AI';
                } else {
                    showNotification('Error al enviar ticket', 'error');
                }
            } catch (error) {
                console.error(error);
                showNotification('Error de conexión', 'error');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    }



    // ==========================================
    // Toast Notification System
    // ==========================================
    function showNotification(message, type = 'info') {
        const existing = document.querySelector('.dash-notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = 'dash-notification';

        // Check current theme
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';

        const colors = {
            success: {
                bg: isLight ? '#dcfce7' : 'rgba(34, 197, 94, 0.15)',
                border: isLight ? '#86efac' : 'rgba(34, 197, 94, 0.3)',
                color: isLight ? '#166534' : '#86efac',
                icon: ''
            },
            error: {
                bg: isLight ? '#fee2e2' : 'rgba(239, 68, 68, 0.15)',
                border: isLight ? '#fca5a5' : 'rgba(239, 68, 68, 0.3)',
                color: isLight ? '#991b1b' : '#fca5a5',
                icon: ''
            },
            info: {
                bg: isLight ? '#f3e8ff' : 'rgba(109, 40, 217, 0.15)',
                border: isLight ? '#d8b4fe' : 'rgba(109, 40, 217, 0.3)',
                color: isLight ? '#6b21a8' : '#c4b5fd',
                icon: 'ℹ'
            }
        };
        const c = colors[type] || colors.info;

        notification.style.cssText = `
            position: fixed; bottom: 2rem; right: 2rem; z-index: 9999;
            background: ${c.bg}; border: 1.5px solid ${c.border}; color: ${c.color};
            padding: 1rem 1.5rem; border-radius: 16px; font-size: 0.95rem;
            display: flex; align-items: center; gap: 0.75rem;
            backdrop-filter: blur(16px); box-shadow: 0 8px 32px rgba(0,0,0,0.15);
            animation: notifSlideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
            font-family: var(--font-main); max-width: 400px;
            font-weight: 500;
        `;
        notification.innerHTML = `<span style="font-size: 1.2rem;">${c.icon}</span><span>${message}</span>`;

        if (!document.getElementById('dashNotifStyles')) {
            const style = document.createElement('style');
            style.id = 'dashNotifStyles';
            style.textContent = `
                @keyframes notifSlideIn { from { opacity: 0; transform: translateY(16px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
                @keyframes notifSlideOut { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(16px); } }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'notifSlideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3500);
    }

    // Initialize
    fetchCards();
    fetchTransactions();
    fetchFinancialActivity('month');
});

// Global functions for QR and Payment Link modals
let currentPaymentData = null;

function _getPaymentUrl() {
    const user = JSON.parse(sessionStorage.getItem('user'));
    const username = user ? (user.username || 'usuario') : 'usuario';
    return {
        qr_url: `${window.location.origin}/pay.html?u=${username}`,
        link: `/pay.html?u=${username}`,
        username: username
    };
}

async function showQRModal() {
    try {
        // Try backend first, fallback to local
        let data;
        try {
            const response = await fetch('/api/users/me/qr', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
            });
            if (response.ok) {
                data = await response.json();
                data.qr_url = `${window.location.origin}${data.qr_url}`;
            }
        } catch (e) { /* fallback below */ }

        if (!data) {
            data = _getPaymentUrl();
        }

        currentPaymentData = data;

        // Clear previous QR
        const qrContainer = document.getElementById('qrCodeContainer');
        qrContainer.innerHTML = '';

        // Generate new QR
        new QRCode(qrContainer, {
            text: data.qr_url,
            width: 256,
            height: 256,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });

        // Show modal
        const modal = document.querySelector('#qrModalBox').parentElement;
        modal.classList.add('active');

    } catch (error) {
        console.error('Error showing QR:', error);
        if (typeof showNotification === 'function') {
            showNotification('Error al generar QR', 'error');
        }
    }
}

function closeQRModal() {
    const modal = document.querySelector('#qrModalBox').parentElement;
    modal.classList.remove('active');
}

function downloadQR() {
    const qrContainer = document.getElementById('qrCodeContainer');
    const canvas = qrContainer.querySelector('canvas');
    const img = qrContainer.querySelector('img');

    let dataUrl;
    if (canvas) {
        dataUrl = canvas.toDataURL('image/png');
    } else if (img) {
        // Fallback: draw the img onto a temporary canvas
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = img.naturalWidth || 256;
        tempCanvas.height = img.naturalHeight || 256;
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
        if (typeof showNotification === 'function') {
            showNotification('QR descargado exitosamente', 'success');
        }
    } else {
        if (typeof showNotification === 'function') {
            showNotification('No se pudo descargar el QR', 'error');
        }
    }
}

async function showLinkModal() {
    try {
        let data;
        try {
            const response = await fetch('/api/users/me/qr', {
                headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
            });
            if (response.ok) {
                data = await response.json();
            }
        } catch (e) { /* fallback below */ }

        if (!data) {
            data = _getPaymentUrl();
        }

        currentPaymentData = data;

        // Display payment link
        const fullUrl = data.qr_url || `${window.location.origin}${data.link}`;
        document.getElementById('paymentLinkDisplay').textContent = fullUrl;

        // Show modal
        const modal = document.querySelector('#linkModalBox').parentElement;
        modal.classList.add('active');

    } catch (error) {
        console.error('Error showing link:', error);
        if (typeof showNotification === 'function') {
            showNotification('Error al obtener link', 'error');
        }
    }
}

function closeLinkModal() {
    const modal = document.querySelector('#linkModalBox').parentElement;
    modal.classList.remove('active');
}

function copyPaymentLink() {
    const linkText = document.getElementById('paymentLinkDisplay').textContent;

    navigator.clipboard.writeText(linkText).then(() => {
        if (typeof showNotification === 'function') {
            showNotification(' Link copiado al portapapeles', 'success');
        }
    }).catch(err => {
        console.error('Error copying to clipboard:', err);
        if (typeof showNotification === 'function') {
            showNotification('Error al copiar link', 'error');
        }
    });
}

// Close modals when clicking outside
document.addEventListener('click', (e) => {
    const qrModalBox = document.getElementById('qrModalBox');
    const linkModalBox = document.getElementById('linkModalBox');

    if (qrModalBox) {
        const qrModal = qrModalBox.parentElement;
        if (e.target === qrModal) closeQRModal();
    }
    if (linkModalBox) {
        const linkModal = linkModalBox.parentElement;
        if (e.target === linkModal) closeLinkModal();
    }
});

// AI Chatbot is now handled by chatbot.js

// Initialize Marketplace
document.addEventListener('DOMContentLoaded', () => {
    const servicesList = document.getElementById('servicesList');
    if (servicesList) {
        const services = [
            { id: 0, name: 'Zykrom Market', icon: 'M20 4H4v2h16V4zm1 10v-2l-1-5H4L3 12v2h1v6h16v-6h1zm-9 4H6v-4h6v4z', color: '#00f0ff', isMarket: true, desc: 'Comprar/Vender' },
            { id: 1, name: 'Netflix', icon: 'M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z', color: '#E50914', desc: 'Pagar' },
            { id: 2, name: 'Spotify', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.69 14.4c-.11.18-.35.24-.53.13-1.46-.89-3.29-1.09-5.46-.6-.21.05-.42-.08-.47-.28-.05-.21.08-.42.28-.47 2.36-.54 4.36-.31 5.95.66.19.11.25.35.13.53l.1.03zm1.12-2.39c-.14.23-.42.32-.65.18-1.66-1.02-4.18-1.31-6.42-.72-.25.07-.52-.08-.59-.34-.07-.25.08-.52.34-.59 2.53-.66 5.34-.33 7.24.84.23.14.31.42.17.65l-.09-.02zm.12-2.48c-1.99-1.18-5.26-1.29-7.14-.72-.32.1-.65-.08-.74-.4-.1-.32.08-.65.4-.74 2.21-.62 5.86-.5 8.16.86.29.17.39.55.22.84-.17.29-.55.39-.84.22l-.06-.06z', color: '#1DB954', desc: 'Pagar' },
            { id: 3, name: 'Steam', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.5 10c0 1.93-1.57 3.5-3.5 3.5S10.5 13.93 10.5 12s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5zm-5.5 5.5v-3.34c-.81.21-1.65.21-2.45-.06L8.13 16.5C8.98 17.15 10.02 17.5 11 17.5h1zm-4-6c0-1.63.85-3.04 2.1-3.8l1.37 2.37c-.31.39-.5.88-.5 1.43 0 .16.03.31.06.46l-2.73 1.57c-.2-.64-.3-1.33-.3-2.03zm7-3c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z', color: '#171a21', desc: 'Pagar' },
            { id: 4, name: 'Amazon', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.3 14.5c-.2.2-.5.2-.7 0-1.8-1.5-4.4-1.5-6.2 0-.2.2-.5.2-.7 0-.2-.2-.2-.5 0-.7 2.2-1.8 5.4-1.8 7.6 0 .2.2.2.5 0 .7z', color: '#FF9900', desc: 'Pagar' },
            { id: 5, name: 'Recarga', icon: 'M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14zm-5-2v2h-4v-2h4zm2-6h-4v2h4v-2z', color: '#00f0ff', desc: 'Pagar' }
        ];

        servicesList.innerHTML = '';
        services.forEach(svc => {
            const el = document.createElement('div');
            el.className = 'glass-panel';
            el.style.minWidth = '130px';
            el.style.padding = '1.2rem';
            el.style.textAlign = 'center';
            el.style.cursor = 'pointer';
            el.style.transition = 'transform 0.3s ease, box-shadow 0.3s ease';
            
            // Highlight Market 
            const bdColor = svc.isMarket ? 'border-color: rgba(0,240,255,0.4); box-shadow: 0 4px 20px rgba(0,240,255,0.15);' : '';
            
            el.innerHTML = `
                <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem auto; ${bdColor}">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="${svc.color}">
                        <path d="${svc.icon}"></path>
                    </svg>
                </div>
                <h4 style="font-size: 0.9rem; margin-bottom: 0.3rem;">${svc.name}</h4>
                <p style="font-size: 0.75rem; color: var(--text-muted); margin: 0;">${svc.desc}</p>
            `;

            el.addEventListener('mouseenter', () => {
                el.style.transform = 'translateY(-5px) scale(1.02)';
                el.style.borderColor = svc.isMarket ? '#00f0ff' : 'var(--grad-cyan)';
                el.style.boxShadow = svc.isMarket ? '0 8px 30px rgba(0, 240, 255, 0.3)' : '0 8px 25px rgba(0, 240, 255, 0.15)';
            });
            el.addEventListener('mouseleave', () => {
                el.style.transform = 'translateY(0) scale(1)';
                el.style.borderColor = 'var(--glass-border)';
                el.style.boxShadow = '0 8px 32px rgba(0,0,0,0.2)';
            });
            el.addEventListener('click', () => {
                if (svc.isMarket) {
                    window.location.href = 'marketplace.html';
                } else if (typeof showNotification === 'function') {
                    showNotification('Iniciando pago de ' + svc.name + '...', 'success');
                } else {
                    alert('Iniciando pago de ' + svc.name + '...');
                }
            });

            servicesList.appendChild(el);
        });
    }
});
