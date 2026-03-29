document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = 'index.html';
        });
    }

    // Load full history
    fetchTransactions();
});

async function fetchTransactions() {
    try {
        const token = localStorage.getItem('token');
        
        const user = JSON.parse(sessionStorage.getItem('user'));
        if(!user) { window.location.href='index.html'; return; }
        
        if (user.sellerApproved) {
            const mn = document.getElementById('miNegocioNavItem');
            if (mn) { mn.classList.remove('hidden'); mn.style.display = ''; }
        }

        const response = await fetch('/api/wallet/transactions', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'x-user-id': user.id
            }
        });


        if (!response.ok) {
            console.warn('Dashboard fetch failed in history, maybe token expired?');
            return;
        }

        const data = await response.json();
        const transactions = data || [];
        const container = document.getElementById('transactionsListFull');
        
        container.innerHTML = '';
        if (transactions.length === 0) {
            container.innerHTML = '<div style="color:var(--text-muted); padding: 1rem; text-align:center;">No hay movimientos todavía.</div>';
            return;
        }

        transactions.forEach(tx => {
            const dateStr = new Date(tx.date).toLocaleString('es-ES', { 
                day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' 
            });
            const isDeposit = tx.amount > 0;
            const prefix = isDeposit ? '+' : '';
            const amountClass = isDeposit ? 'amount-positive' : 'amount-negative';
            const iconHTML = isDeposit ? 
                '<svg class="geom-icon flow" viewBox="0 0 24 24"><path d="M12 2v20M17 7l-5-5-5 5"/></svg>' : 
                '<svg class="geom-icon alert" viewBox="0 0 24 24"><path d="M12 22V2M17 17l-5 5-5-5"/></svg>';
            
            const btn = document.createElement('div');
            btn.className = 'activity-item';
            btn.innerHTML = `
                <div class="activity-icon-container">
                    ${iconHTML}
                </div>
                <div class="activity-details">
                    <h4>${tx.description || 'Transacción'}</h4>
                    <p>${dateStr}</p>
                </div>
                <div class="activity-amount ${amountClass}">
                    ${prefix}{Math.abs(tx.amount).toLocaleString('en-US', {minimumFractionDigits: 2})} USD
                </div>
            `;
            
            btn.addEventListener('click', () => {
                showTxDetails(tx, prefix, dateStr, isDeposit);
            });
            container.appendChild(btn);
        });

    } catch (e) {
        console.error('Error fetching transactions history', e);
    }
}

function showTxDetails(tx, prefix, dateStr, isDeposit) {
    const modal = document.getElementById('transactionDetailModal');
    if(!modal) return;
    
    document.getElementById('modalTxType').innerText = tx.type || (isDeposit ? 'Ingreso' : 'Egreso');
    document.getElementById('modalTxAmount').innerText = `${prefix}{Math.abs(tx.amount).toLocaleString('en-US', {minimumFractionDigits: 2})} USD`;
    document.getElementById('modalTxAmount').style.color = isDeposit ? 'var(--grad-cyan)' : 'var(--text-main)';
    document.getElementById('modalTxDate').innerText = dateStr;
    document.getElementById('modalTxDesc').innerText = tx.description || 'Detalle de transacción';
    document.getElementById('modalTxRef').innerText = 'ID: ' + (tx.id || Math.random().toString(36).substr(2, 9).toUpperCase());
    
    modal.classList.remove('hidden');
}

// Search filter
document.getElementById('searchTxBtn').addEventListener('input', function(e) {
    const term = e.target.value.toLowerCase();
    const items = document.querySelectorAll('.activity-item');
    items.forEach(item => {
        const text = item.querySelector('.activity-details h4').innerText.toLowerCase();
        if(text.includes(term)) {
            item.style.display = 'grid';
        } else {
            item.style.display = 'none';
        }
    });
});
