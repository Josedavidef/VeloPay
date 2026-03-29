const countries = [
    "Argentina", "Bolivia", "Brasil", "Chile", "Colombia", "Costa Rica", "Cuba", "Ecuador",
    "El Salvador", "España", "Estados Unidos", "Guatemala", "Honduras", "México", "Nicaragua",
    "Panamá", "Paraguay", "Perú", "República Dominicana", "Uruguay", "Venezuela",
    "Canadá", "Francia", "Alemania", "Italia", "Portugal", "Reino Unido", "China", "Japón"
];

function setupCountrySelector(inputId, wrapperId, suggestionsId) {
    const input = document.getElementById(inputId);
    const wrapper = document.getElementById(wrapperId);
    let suggestions = document.getElementById(suggestionsId);

    if (!input || !wrapper) return;

    // Fix 1: Ensure wrapper has relative positioning so suggestions align correctly
    wrapper.style.position = 'relative';

    // Fix 2: Ensure Z-Index is high enough and display is correct
    // (We will also update CSS file, but this ensures it works even if CSS is cached/slow)
    if (suggestions) {
        suggestions.style.zIndex = '3000';
    }

    // Create suggestions container if it doesn't exist
    if (!suggestions) {
        suggestions = document.createElement('div');
        suggestions.id = suggestionsId;
        suggestions.className = 'country-suggestions hidden';
        suggestions.style.zIndex = '3000';
        wrapper.appendChild(suggestions);
    }

    // 1. MouseDown on Wrapper/Arrow: Prevent default to stop input blur
    wrapper.addEventListener('mousedown', (e) => {
        if (e.target !== input) {
            e.preventDefault(); // Prevents input from losing focus
        }
    });

    // 2. Click on Wrapper/Arrow: Logic to Toggle
    wrapper.addEventListener('click', (e) => {
        if (e.target === input) {
            // Clicked Input: Default behavior usually focuses. 
            // We also want to ensure it opens.
            // But 'focus' listener handles opening.
            // If already focused and clicked? 'focus' doesn't fire.
            // So we treat input click as "Open if closed".
            if (suggestions.classList.contains('hidden')) {
                renderSuggestions(input.value);
                suggestions.classList.remove('hidden');
            }
            return;
        }

        // Clicked Arrow/Wrapper Background
        if (document.activeElement !== input) {
            // If not focused, focus it. The 'focus' listener will handle Opening.
            input.focus();
        } else {
            // If already focused, Toggle.
            if (suggestions.classList.contains('hidden')) {
                renderSuggestions(''); // Show all
                suggestions.classList.remove('hidden');
            } else {
                suggestions.classList.add('hidden');
            }
        }
    });

    // 3. Focus on Input: Always open
    input.addEventListener('focus', () => {
        renderSuggestions(input.value);
        suggestions.classList.remove('hidden');
    });

    // 4. Input Typing: Filter and Open
    input.addEventListener('input', () => {
        renderSuggestions(input.value);
        suggestions.classList.remove('hidden');
    });

    // 5. Click Outside: Close
    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            suggestions.classList.add('hidden');
            validateSelection();
        }
    });

    function validateSelection() {
        // Optional: clear if invalid
        // const val = input.value.trim();
        // if (val && !countries.includes(val)) { ... }
    }

    function renderSuggestions(filterText) {
        suggestions.innerHTML = '';
        const filtered = countries.filter(c => c.toLowerCase().includes(filterText.toLowerCase()));

        if (filtered.length === 0) {
            const div = document.createElement('div');
            div.className = 'suggestion-item no-match';
            div.textContent = 'No se encontraron resultados';
            suggestions.appendChild(div);
            return;
        }

        filtered.forEach(country => {
            const div = document.createElement('div');
            div.className = 'suggestion-item';
            div.textContent = country;
            div.addEventListener('click', () => {
                console.log(`[DEBUG] Country selected: ${country}`);
                input.value = country;
                input.dispatchEvent(new Event('input')); // Trigger input event for frameworks/listeners
                suggestions.classList.add('hidden');
            });
            suggestions.appendChild(div);
        });
    }
}

// Export for module usage if needed, or just global
window.setupCountrySelector = setupCountrySelector;
