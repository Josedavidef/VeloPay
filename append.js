const fs = require('fs');
const css = `

/* V2 Modal Overrides */
.modal-overlay {
    background: rgba(10, 14, 23, 0.85) !important;
    backdrop-filter: blur(8px);
}

.modal-container {
    background: rgba(20, 25, 40, 0.6) !important;
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid var(--glass-border) !important;
    border-radius: var(--radius-xl) !important;
    padding: 2.5rem !important;
    box-shadow: 0 20px 50px rgba(0,0,0,0.5) !important;
    color: white !important;
}

.modal-container h2 {
    font-size: 1.8rem !important;
    font-weight: 600 !important;
    margin-bottom: 0.5rem !important;
    background: var(--speed-gradient) !important;
    -webkit-background-clip: text !important;
    -webkit-text-fill-color: transparent !important;
}

.modal-container p {
    color: var(--text-muted) !important;
}

.modal-container .close-btn {
    color: var(--text-muted) !important;
    transition: color var(--transition-fast) !important;
}

.modal-container .close-btn:hover {
    color: white !important;
}

.modal-container .form-control, .modal-container input, .modal-container select {
    background: rgba(255, 255, 255, 0.03) !important;
    border: 1px solid var(--glass-border) !important;
    color: white !important;
    border-radius: var(--radius-md) !important;
    padding: 0.8rem 1rem !important;
    transition: border-color var(--transition-fast), background var(--transition-fast) !important;
}

.modal-container .form-control:focus, .modal-container input:focus, .modal-container select:focus {
    border-color: var(--grad-cyan) !important;
    background: rgba(255, 255, 255, 0.08) !important;
    outline: none !important;
}

.modal-container label {
    font-size: 0.75rem !important;
    text-transform: uppercase !important;
    letter-spacing: 1px !important;
    color: var(--text-muted) !important;
    margin-bottom: 0.5rem !important;
    display: block !important;
}
`;
fs.appendFileSync('c:/Proyectos/DW/src/main/resources/static/css/v2-style.css', css);
console.log('Appended modal overrides to v2-style.css');
