document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const handle = urlParams.get('u');

    if (!handle) {
        document.body.innerHTML = '<h2 style="color:white;text-align:center;">Enlace inválido</h2>';
        return;
    }

    const payUserPhoto = document.getElementById('payUserPhoto');
    const payUserEmoji = document.getElementById('payUserEmoji');
    const payUserName = document.getElementById('payUserName');
    const payForm = document.getElementById('payForm');
    const payStatus = document.getElementById('payStatus');

    // Check for pre-filled amount and message
    const prefillAmount = urlParams.get('amount');
    const prefillMessage = urlParams.get('message');
    if (prefillAmount) document.getElementById('payAmount').value = prefillAmount;
    if (prefillMessage) document.getElementById('payMessage').value = prefillMessage;

    // 1. Fetch User Info
    try {
        const response = await fetch(`/api/public/user/${handle}`);
        const data = await response.json();

        if (response.ok) {
            payUserName.textContent = data.name;
            if (data.photo) {
                payUserPhoto.src = data.photo;
                payUserPhoto.style.display = 'block';
                payUserEmoji.style.display = 'none';
            }
            payForm.dataset.toHandle = handle;
        } else {
            payUserName.textContent = 'Usuario no encontrado';
            payForm.style.display = 'none';
        }
    } catch (error) {
        console.error(error);
        payUserName.textContent = 'Error de conexión';
    }

    // 2. Handle Payment
    payForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const amount = parseFloat(document.getElementById('payAmount').value);
        const message = document.getElementById('payMessage').value;

        // Check if user is logged in (simplified check via localStorage)
        const user = JSON.parse(sessionStorage.getItem('user'));
        if (!user) {
            // Redirect to login with return URL including current amount and message
            let currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set('amount', document.getElementById('payAmount').value);
            if (message) currentUrl.searchParams.set('message', message);
            
            // User requested an aesthetic modal or redirect. We are redirecting to login with return params.
            window.location.href = `index.html?returnTo=${encodeURIComponent(currentUrl.toString())}`;
            return;
        }

        if (confirm(`¿Enviar $${amount.toFixed(2)} a ${payUserName.textContent}?`)) {
            try {
                const response = await fetch('/api/public/pay', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        fromUserId: user.id,
                        toUserHandle: handle,
                        amount: amount,
                        message: message
                    })
                });

                const result = await response.json();

                if (response.ok) {
                    payStatus.textContent = '¡Pago enviado exitosamente!';
                    payStatus.style.color = '#4ade80';
                    payForm.reset();
                    // Update local balance if successful
                    user.balance = result.newBalance;
                    sessionStorage.setItem('user', JSON.stringify(user));
                    setTimeout(() => window.location.href = 'dashboard.html', 2000);
                } else {
                    payStatus.textContent = result.error || 'Error al enviar pago';
                    payStatus.style.color = '#f87171';
                }
            } catch (error) {
                payStatus.textContent = 'Error de conexión';
            }
        }
    });
});

