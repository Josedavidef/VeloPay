/* ============================================================
   AI Chatbot — VeloPay (Gemini Backend)
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {

    var toggleBtn = document.getElementById('aiChatbotToggle');
    var chatBox = document.getElementById('aiChatbotBox');
    var closeBtn = document.getElementById('aiChatbotClose');
    var messagesContainer = document.getElementById('aiChatbotMessages');
    var chatInput = document.getElementById('aiChatInput');
    var sendBtn = document.getElementById('aiChatSendBtn');

    console.log('[Chatbot] Init — toggle:', !!toggleBtn, ', box:', !!chatBox);

    if (!toggleBtn) {
        console.warn('[Chatbot] Toggle button not found');
        return;
    }

    // Conversation history for context (kept in memory for session)
    var conversationHistory = [];
    var isOpen = false;

    // ---- Toggle open/close ----
    toggleBtn.addEventListener('click', function () {
        console.log('[Chatbot] Toggle clicked, currently open:', isOpen);
        if (!chatBox) {
            chatBox = document.getElementById('aiChatbotBox');
            console.log('[Chatbot] Re-queried chatBox:', !!chatBox);
        }
        if (!chatBox) return;

        isOpen = !isOpen;
        if (isOpen) {
            chatBox.style.display = 'flex';
            chatBox.classList.add('open');
            if (chatInput) {
                setTimeout(function () { chatInput.focus(); }, 300);
            }
        } else {
            chatBox.classList.remove('open');
            setTimeout(function () { chatBox.style.display = 'none'; }, 300);
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            isOpen = false;
            if (chatBox) {
                chatBox.classList.remove('open');
                setTimeout(function () { chatBox.style.display = 'none'; }, 300);
            }
        });
    }

    // ---- Send message ----
    function sendMessage() {
        if (!chatInput) return;
        var text = chatInput.value.trim();
        if (!text) return;

        // Re-acquire messages container if needed
        if (!messagesContainer) {
            messagesContainer = document.getElementById('aiChatbotMessages');
        }

        // Add user message to UI
        appendMessage(text, 'user');
        chatInput.value = '';
        chatInput.disabled = true;
        if (sendBtn) sendBtn.disabled = true;

        // Show typing indicator
        var typingEl = showTypingIndicator();

        // Call backend
        var token = sessionStorage.getItem('token');
        fetch('/api/ai/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? 'Bearer ' + token : ''
            },
            body: JSON.stringify({
                message: text,
                history: conversationHistory.slice(-10) // Last 10 messages for context
            })
        })
            .then(function (res) {
                if (!res.ok) throw new Error('Error del servidor');
                return res.json();
            })
            .then(function (data) {
                removeTypingIndicator(typingEl);
                var reply = data.reply || 'No se recibió respuesta.';
                appendMessage(reply, 'bot');

                // Save to history
                conversationHistory.push({ role: 'user', text: text });
                conversationHistory.push({ role: 'model', text: reply });
            })
            .catch(function (err) {
                removeTypingIndicator(typingEl);
                appendMessage('Lo siento, hubo un error al procesar tu mensaje. Intenta de nuevo. 🔄', 'bot');
                console.error('[Chatbot] Error:', err);
            })
            .then(function () {
                // finally
                if (chatInput) {
                    chatInput.disabled = false;
                    chatInput.focus();
                }
                if (sendBtn) sendBtn.disabled = false;
            });
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (chatInput) {
        chatInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }

    // ---- DOM helpers ----
    function appendMessage(text, sender) {
        if (!messagesContainer) return;

        var msgDiv = document.createElement('div');
        msgDiv.className = 'ai-chat-msg ' + (sender === 'user' ? 'ai-chat-user' : 'ai-chat-bot');

        var bubble = document.createElement('div');
        bubble.className = 'ai-chat-bubble';

        // Basic markdown-like formatting
        var formatted = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
        bubble.innerHTML = formatted;

        msgDiv.appendChild(bubble);
        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function showTypingIndicator() {
        if (!messagesContainer) return null;

        var typingDiv = document.createElement('div');
        typingDiv.className = 'ai-chat-msg ai-chat-bot ai-chat-typing';
        typingDiv.innerHTML =
            '<div class="ai-chat-bubble">' +
            '<span class="typing-dot"></span>' +
            '<span class="typing-dot"></span>' +
            '<span class="typing-dot"></span>' +
            '</div>';
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        return typingDiv;
    }

    function removeTypingIndicator(el) {
        if (el && el.parentNode) {
            el.parentNode.removeChild(el);
        }
    }
});
