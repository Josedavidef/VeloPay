document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadUsers();

    // Auth Check (Basic frontend check)
    fetch('/api/admin/stats', {
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
    })
        .then(res => {
            if (res.status === 403 || res.status === 401) {
                alert('Acceso Denegado. No eres administrador.');
                window.location.href = '/index.html';
            }
        }).catch(err => console.error(err));
});

/* --- Stats --- */
async function loadStats() {
    try {
        const res = await fetch('/api/admin/stats', {
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (!res.ok) return;
        const data = await res.json();

        document.getElementById('totalUsers').textContent = data.totalUsers;
        document.getElementById('activeUsers').textContent = data.totalUsers - (data.blockedUsers || 0);
        document.getElementById('totalMoney').textContent = `$${data.totalMoney.toFixed(2)}`;
        document.getElementById('totalTransactions').textContent = data.totalTransactions;
    } catch (err) {
        console.error(err);
    }
}

/* --- Users --- */
async function loadUsers() {
    const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
    });
    if (!res.ok) return;
    const users = await res.json();

    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    users.forEach(u => {
        const tr = document.createElement('tr');

        // Auth provider badge
        const authBadge = u.auth_provider === 'google'
            ? '<span style="background:#4285f4; color:white; padding:2px 8px; border-radius:4px; font-size:0.75rem;">Google</span>'
            : '<span style="background:#6b7280; color:white; padding:2px 8px; border-radius:4px; font-size:0.75rem;">Local</span>';

        // Status badge styling
        const statusColors = {
            active: 'background:#10b981; color:white;',
            inactive: 'background:#f59e0b; color:white;',
            deleted: 'background:#ef4444; color:white;'
        };
        const statusStyle = statusColors[u.status] || statusColors.active;

        // Action buttons based on status
        let actionButtons = '';
        if (u.role !== 'admin') {
            if (u.status === 'active') {
                actionButtons = `
                    <button onclick="deactivateUser('${u.id}')" class="btn-action btn-warning">Desactivar</button>
                    <button onclick="deleteUser('${u.id}')" class="btn-action btn-danger">Eliminar</button>
                `;
            } else if (u.status === 'inactive') {
                actionButtons = `
                    <button onclick="reactivateUser('${u.id}')" class="btn-action btn-success">Reactivar</button>
                    <button onclick="deleteUser('${u.id}')" class="btn-action btn-danger">Eliminar</button>
                `;
            } else if (u.status === 'deleted') {
                actionButtons = `
                    <button onclick="reactivateUser('${u.id}')" class="btn-action btn-success">Restaurar</button>
                `;
            }
        } else {
            actionButtons = '<span style="color:#6d28d9; font-weight:600;">Admin</span>';
        }

        tr.innerHTML = `
            <td>#${u.id}</td>
            <td>
                <div style="font-weight:600;">${u.name}</div>
                <div style="font-size:0.8rem; color:#9ca3af;">${u.email}</div>
                <div style="font-size:0.75rem; color:#6b7280;">@${u.username || 'no-username'}</div>
            </td>
            <td>${authBadge}</td>
            <td>$${u.balance.toFixed(2)}</td>
            <td><span style="${statusStyle} padding:4px 12px; border-radius:6px; font-size:0.8rem; font-weight:600;">${u.status.toUpperCase()}</span></td>
            <td>${u.role}</td>
            <td>${actionButtons}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Account action functions
async function deactivateUser(userId) {
    const res = await fetch(`/api/admin/users/${userId}/deactivate`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': sessionStorage.getItem('userId') }
    });

    if (res.ok) {
        alert('Cuenta desactivada exitosamente');
        loadUsers();
        loadStats();
    } else {
        const error = await res.json();
        alert(error.error || 'Error al desactivar cuenta');
    }
}

async function reactivateUser(userId) {
    const res = await fetch(`/api/admin/users/${userId}/reactivate`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': sessionStorage.getItem('userId') }
    });

    if (res.ok) {
        alert('Cuenta reactivada exitosamente');
        loadUsers();
        loadStats();
    } else {
        const error = await res.json();
        alert(error.error || 'Error al reactivar cuenta');
    }
}

async function deleteUser(userId) {
    const res = await fetch(`/api/admin/users/${userId}/delete`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token'), 'x-user-id': sessionStorage.getItem('userId') }
    });

    if (res.ok) {
        alert('Cuenta eliminada exitosamente');
        loadUsers();
        loadStats();
    } else {
        const error = await res.json();
        alert(error.error || 'Error al eliminar cuenta');
    }
}

/* --- Transactions (Simple Tab Switch Logic) --- */
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        e.target.classList.add('active');

        const view = e.target.dataset.view;
        // Simple view switching mechanism
        if (view === 'users') {
            document.getElementById('usersSection').style.display = 'block';
            document.getElementById('transactionsSection').style.display = 'none';
            document.getElementById('marketplaceSection').style.display = 'none';
            document.getElementById('savingsSection').style.display = 'none';
        } else if (view === 'transactions') {
            document.getElementById('usersSection').style.display = 'none';
            document.getElementById('transactionsSection').style.display = 'block';
            document.getElementById('marketplaceSection').style.display = 'none';
            document.getElementById('savingsSection').style.display = 'none';
            loadTransactions();
        } else if (view === 'marketplace') {
            document.getElementById('usersSection').style.display = 'none';
            document.getElementById('transactionsSection').style.display = 'none';
            document.getElementById('marketplaceSection').style.display = 'block';
            document.getElementById('savingsSection').style.display = 'none';
            loadMarketplace();
        } else if (view === 'savings') {
            document.getElementById('usersSection').style.display = 'none';
            document.getElementById('transactionsSection').style.display = 'none';
            document.getElementById('marketplaceSection').style.display = 'none';
            document.getElementById('savingsSection').style.display = 'block';
            loadSavings();
        } else {
            document.getElementById('usersSection').style.display = 'block'; // Default to dashboard/users
            document.getElementById('transactionsSection').style.display = 'none';
            document.getElementById('marketplaceSection').style.display = 'none';
            document.getElementById('savingsSection').style.display = 'none';
        }
    });
});

async function loadTransactions() {
    const res = await fetch('/api/admin/transactions', {
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
    });
    if (!res.ok) return;
    const txs = await res.json();

    const tbody = document.getElementById('txTableBody');
    tbody.innerHTML = '';

    txs.forEach(tx => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${tx.id}</td>
            <td>${tx.sender_name || 'Sistema'} <br> -> ${tx.receiver_name || 'Sistema'}</td>
            <td>$${tx.amount.toFixed(2)}</td>
            <td>${tx.type}</td>
            <td>${new Date(tx.date).toLocaleDateString()}</td>
            <td>
                ${tx.type === 'transfer_out' ? `
                    <button class="btn-reverse" onclick="reverseTx('${tx.id}')">Revertir</button>
                ` : '-'}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function reverseTx(id) {
    const res = await fetch(`/api/admin/transactions/${id}/reverse`, { 
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
    });
    if (res.ok) {
        alert('Transaccion revertida con exito');
        loadTransactions();
    } else {
        alert('Error al revertir');
    }
}

/* --- Marketplace --- */
async function loadMarketplace() {
    try {
        const res = await fetch('/api/admin/business-requests', {
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (!res.ok) return;
        const requests = await res.json();

        const tbody = document.getElementById('businessRequestsTableBody');
        tbody.innerHTML = '';

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#9ca3af; padding:2rem;">No hay solicitudes pendientes</td></tr>';
        } else {
            requests.forEach(req => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>#${req.id}</td>
                    <td>
                        <div style="font-weight:600;">${req.userName || 'Desconocido'}</div>
                        <div style="font-size:0.8rem; color:#9ca3af;">${req.userEmail || ''}</div>
                    </td>
                    <td>${req.businessName || 'Sin nombre'}</td>
                    <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis;">${req.businessDescription || 'Sin descripcion'}</td>
                    <td><span style="background:#f59e0b; color:white; padding:4px 12px; border-radius:6px; font-size:0.8rem; font-weight:600;">${(req.status || 'pending').toUpperCase()}</span></td>
                    <td>
                        <button onclick="approveRequest('${req.id}')" class="btn-action btn-success">Aprobar</button>
                        <button onclick="rejectRequest('${req.id}')" class="btn-action btn-danger">Rechazar</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // Load commission balance
        const statsRes = await fetch('/api/admin/stats', {
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (statsRes.ok) {
            const stats = await statsRes.json();
            const commEl = document.getElementById('adminCommissionBalance');
            if (commEl) {
                commEl.textContent = `$${(stats.commissionBalance || 0).toFixed(2)}`;
            }
        }
    } catch (err) {
        console.error('Error loading marketplace:', err);
    }
}

async function approveRequest(id) {
    if (!confirm('¿Aprobar esta solicitud de vendedor?')) return;
    try {
        const res = await fetch(`/api/admin/business-requests/${id}/approve`, {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (res.ok) {
            alert('Solicitud aprobada exitosamente');
            loadMarketplace();
        } else {
            const err = await res.json();
            alert(err.error || 'Error al aprobar');
        }
    } catch (err) {
        console.error(err);
        alert('Error de conexion');
    }
}

async function rejectRequest(id) {
    const notes = prompt('Motivo del rechazo (opcional):') || '';
    try {
        const res = await fetch(`/api/admin/business-requests/${id}/reject`, {
            method: 'POST',
            headers: { 
                'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ notes: notes })
        });
        if (res.ok) {
            alert('Solicitud rechazada');
            loadMarketplace();
        } else {
            const err = await res.json();
            alert(err.error || 'Error al rechazar');
        }
    } catch (err) {
        console.error(err);
        alert('Error de conexion');
    }
}

/* --- Savings --- */
async function loadSavings() {
    try {
        const res = await fetch('/api/admin/savings-metrics', {
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (!res.ok) return;
        const data = await res.json();

        const activeEl = document.getElementById('totalActiveSavingsGoals');
        const savedEl = document.getElementById('totalSavingsAmount');
        const targetEl = document.getElementById('totalSavingsTarget');

        if (activeEl) activeEl.textContent = data.activeGoals || 0;
        if (savedEl) savedEl.textContent = `$${(data.totalSaved || 0).toFixed(2)}`;
        if (targetEl) targetEl.textContent = `$${(data.totalTargeted || 0).toFixed(2)}`;

        // List all savings goals
        loadSavingsGoals();
    } catch (err) {
        console.error('Error loading savings metrics:', err);
    }
}

async function loadSavingsGoals() {
    try {
        const res = await fetch('/api/admin/savings-goals', {
            headers: { 'Authorization': 'Bearer ' + sessionStorage.getItem('token') }
        });
        if (!res.ok) return;
        const goals = await res.json();

        const tbody = document.getElementById('savingsTableBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        if (goals.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#9ca3af; padding:2rem;">No hay metas de ahorro activas</td></tr>';
            return;
        }

        goals.forEach(g => {
            const tr = document.createElement('tr');
            const progress = g.targetAmount > 0 ? ((g.currentAmount / g.targetAmount) * 100).toFixed(1) : 0;
            const progressColor = progress >= 100 ? '#10b981' : (progress < 50 ? '#ef4444' : '#f59e0b');

            tr.innerHTML = `
                <td>#${g.id}</td>
                <td>
                    <div style="font-weight:600;">${g.userName || 'Desconocido'}</div>
                    <div style="font-size:0.8rem; color:#9ca3af;">${g.userEmail || ''}</div>
                </td>
                <td>${g.name || 'Sin nombre'}</td>
                <td>
                    <div style="font-weight:600; color:${progressColor};">${progress}%</div>
                    <div style="font-size:0.8rem; color:#9ca3af;">$${(g.currentAmount || 0).toFixed(2)} / $${(g.targetAmount || 0).toFixed(2)}</div>
                </td>
                <td>${g.deadline ? new Date(g.deadline).toLocaleDateString() : 'Sin Límite'}</td>
                <td><span style="background:${g.status === 'completed' ? '#10b981' : (g.status === 'cancelled' ? '#ef4444' : '#f59e0b')}; color:white; padding:4px 12px; border-radius:6px; font-size:0.8rem; font-weight:600;">${(g.status || 'active').toUpperCase()}</span></td>
                <td>
                    <button onclick="sendSavingsMessage('${g.id}')" class="btn-action btn-primary" style="background-color:#6d28d9;">Mandar Mensaje</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error loading savings goals list:', err);
    }
}

async function sendSavingsMessage(id) {
    const message = prompt('Escribe el consejo o pregunta para este usuario sobre su meta de ahorro:');
    if (!message || message.trim() === '') return;

    try {
        const res = await fetch(`/api/admin/savings-goals/${id}/message`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('token'),
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: message })
        });

        if (res.ok) {
            alert('Mensaje enviado al usuario exitosamente');
        } else {
            const err = await res.json();
            alert(err.error || 'Error al enviar el mensaje');
        }
    } catch (err) {
        console.error(err);
        alert('Error de conexión');
    }
}
