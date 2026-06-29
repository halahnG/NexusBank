document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const usernameError = document.getElementById('usernameError');
    const passwordError = document.getElementById('passwordError');
    const generalError = document.getElementById('generalError');
    const loginBtn = document.getElementById('loginBtn');

    // Basic real-time validation
    usernameInput.addEventListener('input', () => {
        if (usernameInput.value.trim().length > 0) {
            usernameError.textContent = '';
        }
    });

    passwordInput.addEventListener('input', () => {
        if (passwordInput.value.length > 0) {
            passwordError.textContent = '';
        }
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        let isValid = true;

        if (!username) {
            usernameError.textContent = 'El usuario es requerido.';
            isValid = false;
        }
        
        if (!password) {
            passwordError.textContent = 'La contraseña es requerida.';
            isValid = false;
        }

        if (!isValid) return;

        // Visual feedback during request
        const originalBtnText = loginBtn.innerHTML;
        loginBtn.innerHTML = '<span>Verificando...</span>';
        loginBtn.disabled = true;
        generalError.classList.add('hidden');

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (data.success) {
                // Store user info in localStorage for the prototype
                localStorage.setItem('nexus_user', JSON.stringify(data.user));
                window.location.href = '/dashboard.html';
            } else {
                generalError.textContent = data.message;
                generalError.classList.remove('hidden');
                generalError.classList.add('show');
            }
        } catch (error) {
            generalError.textContent = 'Error de conexión con el servidor.';
            generalError.classList.remove('hidden');
            generalError.classList.add('show');
        } finally {
            loginBtn.innerHTML = originalBtnText;
            loginBtn.disabled = false;
        }
    });
});
