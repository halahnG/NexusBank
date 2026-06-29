document.addEventListener('DOMContentLoaded', () => {
    // Session check
    const user = JSON.parse(localStorage.getItem('nexus_user'));
    if (!user) {
        window.location.href = '/index.html';
        return;
    }

    // --- DOM Elements ---
    const userNameEl = document.getElementById('userName');
    const userInitialsEl = document.getElementById('userInitials');
    const userBalanceEl = document.getElementById('userBalance');
    const userTotalBalanceEl = document.getElementById('userTotalBalance');
    const userSavingsBalanceEl = document.getElementById('userSavingsBalance');
    const totalInvestmentsEl = document.getElementById('totalInvestments');
    const investmentsContainer = document.getElementById('investmentsContainer');
    const cardHolderNameEls = document.querySelectorAll('.cardHolderNameDisplay');
    const debitBalanceDisplayEl = document.querySelector('.debitBalanceDisplay');
    const settingsNameEl = document.getElementById('settingsName');
    
    // Transactions
    const transactionsListEl = document.getElementById('transactionsList');
    const fullTransactionsListEl = document.getElementById('fullTransactionsList');
    const searchInput = document.getElementById('searchInput');
    const filterBtn = document.getElementById('filterBtn');
    
    // Transfer Flow
    const transferForm = document.getElementById('transferForm');
    const targetAccountInput = document.getElementById('targetAccount');
    const transferAmountInput = document.getElementById('transferAmount');
    const transferBtn = document.getElementById('transferBtn');
    const transferFeedback = document.getElementById('transferFeedback');

    // Pay Card Flow
    const payCardForm = document.getElementById('payCardForm');
    const payCardAmountInput = document.getElementById('payCardAmount');
    const payCardBtn = document.getElementById('payCardBtn');
    const payCardFeedback = document.getElementById('payCardFeedback');
    const creditUsedAmountEl = document.getElementById('creditUsedAmount');
    const creditAvailableAmountEl = document.getElementById('creditAvailableAmount');
    
    // Settings & Security
    const profileForm = document.getElementById('profileForm');
    const securityForm = document.getElementById('securityForm');
    const profileFeedback = document.getElementById('profileFeedback');
    const securityFeedback = document.getElementById('securityFeedback');
    
    const lockBtns = document.querySelectorAll('.lock-card-btn');
    const debitCardEl = document.getElementById('debitCardEl');
    const creditCardEl = document.getElementById('creditCardEl');
    const cardsContainer = document.getElementById('cardsContainer');
    const totalDebitAvailableEl = document.getElementById('totalDebitAvailable');
    const totalCreditAvailableEl = document.getElementById('totalCreditAvailable');
    const totalCardsDebtEl = document.getElementById('totalCardsDebt');

    // Savings Transfer
    const savingsForm = document.getElementById('savingsForm');
    const savingsDirection = document.getElementById('savingsDirection');
    const savingsAmount = document.getElementById('savingsAmount');
    const savingsFeedback = document.getElementById('savingsFeedback');
    const savingsSubmitBtn = document.getElementById('savingsSubmitBtn');

    // Add External Card
    const addCardForm = document.getElementById('addCardForm');
    const addCardBank = document.getElementById('addCardBank');
    const addCardType = document.getElementById('addCardType');
    const addCardLastFour = document.getElementById('addCardLastFour');
    const addCardBalance = document.getElementById('addCardBalance');
    const addCardDebt = document.getElementById('addCardDebt');
    const addCardFeedback = document.getElementById('addCardFeedback');
    const addCardSubmitBtn = document.getElementById('addCardSubmitBtn');

    const logoutBtn = document.getElementById('logoutBtn');
    
    let expensesChartInstance = null;
    let bigExpensesChartInstance = null;
    let currentBalance = 0;

    // --- SPA Navigation Logic ---
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            viewSections.forEach(view => view.classList.remove('active'));
            
            item.classList.add('active');
            document.getElementById(`view-${targetId}`).classList.add('active');
        });
    });

    // Format currency helper
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(amount);
    };

    const updateCardLockUI = (cardType, isLocked) => {
        const cardEl = cardType === 'debit' ? debitCardEl : creditCardEl;
        if (!cardEl) return;
        const btn = cardEl.querySelector('.lock-card-btn');
        if (isLocked) {
            cardEl.classList.add('locked');
            btn.innerHTML = "<i class='bx bxs-lock'></i>";
            btn.title = "Descongelar Tarjeta";
        } else {
            cardEl.classList.remove('locked');
            btn.innerHTML = "<i class='bx bx-lock-open-alt'></i>";
            btn.title = "Congelar Tarjeta";
        }
    };

    const initDashboard = async () => {
        try {
            const response = await fetch(`/api/dashboard/${user.id}`);
            const data = await response.json();

            if (data.success) {
                const fullName = data.data.name;
                currentBalance = data.data.balance;
                let savingsBalance = data.data.savings_balance;
                let investmentsBalance = data.data.investments_balance || 0;
                
                userNameEl.textContent = fullName.split(' ')[0];
                userInitialsEl.textContent = fullName.charAt(0).toUpperCase();
                userBalanceEl.textContent = formatCurrency(currentBalance);
                
                if (userSavingsBalanceEl) userSavingsBalanceEl.textContent = formatCurrency(savingsBalance);
                
                // Aggregate cards data
                let totalDebitAvailable = currentBalance; // Assuming debit card accesses main balance
                let totalCreditAvailable = (data.data.credit_limit - data.data.credit_used); // Add Nexus credit available
                let totalDebt = data.data.credit_used;
                let totalExternalDebit = 0;
                
                const externalCards = data.data.external_cards || [];
                externalCards.forEach(card => {
                    if (card.card_type === 'debit') {
                        totalDebitAvailable += card.balance;
                        totalExternalDebit += card.balance;
                    } else if (card.card_type === 'credit') {
                        totalCreditAvailable += card.balance;
                        totalDebt += card.debt;
                    }
                });
                
                if (userTotalBalanceEl) userTotalBalanceEl.textContent = formatCurrency(currentBalance + savingsBalance + investmentsBalance + totalExternalDebit);
                
                if (totalInvestmentsEl) totalInvestmentsEl.textContent = formatCurrency(investmentsBalance);
                
                cardHolderNameEls.forEach(el => el.textContent = fullName.toUpperCase());
                if (debitBalanceDisplayEl) debitBalanceDisplayEl.textContent = formatCurrency(currentBalance);
                
                if(settingsNameEl) settingsNameEl.value = fullName;
                
                // Update Credit Card info
                if (creditUsedAmountEl) creditUsedAmountEl.textContent = formatCurrency(data.data.credit_used);
                if (creditAvailableAmountEl) creditAvailableAmountEl.textContent = formatCurrency(data.data.credit_limit - data.data.credit_used);
                
                if (data.data.debit_locked) updateCardLockUI('debit', true);
                if (data.data.credit_locked) updateCardLockUI('credit', true);

                if (totalDebitAvailableEl) totalDebitAvailableEl.textContent = formatCurrency(totalDebitAvailable);
                if (totalCreditAvailableEl) totalCreditAvailableEl.textContent = formatCurrency(totalCreditAvailable);
                if (totalCardsDebtEl) totalCardsDebtEl.textContent = formatCurrency(totalDebt);
                
                if (cardsContainer) renderExternalCards(externalCards);
                
                const debtsContainer = document.getElementById('debtsListContainer');
                if (debtsContainer) {
                    debtsContainer.innerHTML = '';
                    let hasDebts = false;
                    
                    if (data.data.credit_used > 0) {
                        hasDebts = true;
                        debtsContainer.innerHTML += `
                            <li class="tx-item">
                                <div class="tx-info">
                                    <div class="tx-icon" style="background: rgba(212, 136, 100, 0.1); color: var(--primary-color);">
                                        <i class='bx bx-credit-card'></i>
                                    </div>
                                    <div class="tx-details">
                                        <h4>Línea de Crédito Infinite</h4>
                                        <p style="color: #6be585;"><i class='bx bx-check-shield'></i> Pago Automático Activo (Día 5)</p>
                                    </div>
                                </div>
                                <div class="tx-amount" style="color: #ff6b6b;">
                                    ${formatCurrency(data.data.credit_used)}
                                </div>
                            </li>
                        `;
                    }
                    
                    externalCards.forEach(card => {
                        if (card.card_type === 'credit' && card.debt > 0) {
                            hasDebts = true;
                            debtsContainer.innerHTML += `
                                <li class="tx-item">
                                    <div class="tx-info">
                                        <div class="tx-icon" style="background: rgba(136, 187, 212, 0.1); color: #88bbd4;">
                                            <i class='bx bx-credit-card-alt'></i>
                                        </div>
                                        <div class="tx-details">
                                            <h4>${card.bank_name} - Crédito</h4>
                                            <p style="color: var(--text-muted);"><i class='bx bx-error-circle'></i> Pago Manual Requerido</p>
                                        </div>
                                    </div>
                                    <div class="tx-amount" style="color: #ff6b6b;">
                                        ${formatCurrency(card.debt)}
                                    </div>
                                </li>
                            `;
                        }
                    });
                    
                    if (!hasDebts) {
                        debtsContainer.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 2rem; width: 100%;">¡Felicidades! No tienes deudas activas.</div>';
                    }
                }
                
                const investments = data.data.investments || [];
                if (investmentsContainer) renderInvestments(investments);
                
                // Populate categories dynamically
                const categoryFilter = document.getElementById('categoryFilter');
                if (categoryFilter) {
                    const categories = [...new Set(data.data.transactions.map(tx => tx.category))].filter(Boolean);
                    categoryFilter.innerHTML = '<option value="">Todas las Categorías</option>';
                    categories.forEach(cat => {
                        categoryFilter.innerHTML += `<option value="${cat}">${cat}</option>`;
                    });
                }

                renderTransactionsList(transactionsListEl, data.data.transactions, 3);
                renderTransactionsList(fullTransactionsListEl, data.data.transactions, null);
                renderAnalyticsCharts(data.data.transactions);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        }
    };

    const renderInvestments = (investments) => {
        if (!investmentsContainer) return;
        investmentsContainer.innerHTML = '';
        if (investments.length === 0) {
            investmentsContainer.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 2rem; width: 100%;">No tienes inversiones activas</div>';
            return;
        }
        
        investments.forEach(inv => {
            const el = document.createElement('div');
            el.className = 'card';
            el.style.width = '300px';
            el.innerHTML = `
                <div style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 0.5rem;">Fondo</div>
                <h4 style="margin-bottom: 1rem;">${inv.fund_name}</h4>
                <div class="balance-amount" style="font-size: 1.8rem; margin-bottom: 0.5rem;">${formatCurrency(inv.amount)}</div>
                <div style="color: #6be585; font-size: 0.9rem; display: flex; align-items: center; gap: 5px;">
                    <i class='bx bx-trending-up'></i> +${inv.return_rate}% Retorno
                </div>
            `;
            investmentsContainer.appendChild(el);
        });
    };

    window.deleteExternalCard = async (cardId) => {
        try {
            const res = await fetch(`/api/remove-external-card/${cardId}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                initDashboard(); // Reload data
            } else {
                alert(data.message || 'Error al eliminar tarjeta');
            }
        } catch (err) {
            console.error('Error deleting card:', err);
            alert('Error de conexión');
        }
    };

    window.toggleExtCardData = function(btn, targetClass, e) {
        if (e) e.preventDefault();
        const targetEl = document.querySelector(targetClass);
        
        // If already showing, hide it immediately
        if (targetEl.getAttribute('data-showing') === 'true') {
            targetEl.textContent = targetEl.getAttribute('data-hidden');
            targetEl.setAttribute('data-showing', 'false');
            btn.innerHTML = "<i class='bx bx-show'></i>";
            return;
        }

        // Prompt for PIN via the existing pinModal logic by triggering a fake click event or direct setup
        pinMode = 'REVEAL_CARD';
        currentTargetCardClass = targetClass;
        if (!targetEl.getAttribute('data-hidden')) {
            targetEl.setAttribute('data-hidden', targetEl.textContent);
        }

        pinInput.value = '';
        pinModalFeedback.textContent = '';
        
        if (userPin) {
            pinModalTitle.textContent = "Verificación de Seguridad";
            pinModalDesc.textContent = "Ingresa tu PIN de 4 dígitos para revelar los datos.";
        } else {
            pinModalTitle.textContent = "Crea tu PIN";
            pinModalDesc.textContent = "No tienes un PIN. Crea uno nuevo de 4 dígitos para proteger tus tarjetas.";
        }
        
        pinModal.classList.remove('hidden');
        setTimeout(() => pinModal.classList.add('show'), 10);
        pinInput.focus();
    };

    const renderExternalCards = (cards) => {
        const existingExternal = cardsContainer.querySelectorAll('.external-card');
        existingExternal.forEach(el => el.remove());
        
        cards.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'external-card';
            const typeStr = card.card_type === 'credit' ? 'Crédito' : 'Débito';
            
            cardEl.innerHTML = `
                <div>
                    <div style="font-size: 0.9rem; margin-bottom: 1rem; color: #88bbd4; display: flex; justify-content: space-between; align-items: start;">
                        <span>${card.bank_name}</span>
                        <button class="lock-card-btn" style="background: rgba(255, 76, 76, 0.15); color: #ff6b6b; width: 30px; height: 30px;" onclick="window.deleteExternalCard(${card.id})" title="Eliminar Tarjeta"><i class='bx bx-trash'></i></button>
                    </div>
                    <div class="card-chip" style="background: linear-gradient(135deg, #a8c0ce, #88bbd4);"></div>
                    <div style="display: flex; align-items: center; justify-content: space-between;">
                        <div class="card-number ext-card-number-${card.id}" data-full="${card.card_number || ('**** **** **** ' + card.last_four)}" data-cvv="***" style="font-size: 1.3rem;">**** **** **** ${card.last_four}</div>
                        <button class="btn-icon" title="Ver Datos" onclick="window.toggleExtCardData(this, '.ext-card-number-${card.id}', event)"><i class='bx bx-show'></i></button>
                    </div>
                </div>
                <div class="card-details">
                    <div>
                        <div style="font-size: 0.7rem; text-transform: uppercase;">Tipo</div>
                        <div>${typeStr}</div>
                    </div>
                    <div>
                        <div style="font-size: 0.7rem; text-transform: uppercase;">${card.card_type === 'credit' ? 'Cupo Disp.' : 'Saldo'}</div>
                        <div>${formatCurrency(card.balance)}</div>
                    </div>
                </div>
            `;
            cardsContainer.appendChild(cardEl);
        });
    };

    const renderTransactionsList = (container, transactions, limit) => {
        container.innerHTML = '';
        if (transactions.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay movimientos recientes</div>';
            return;
        }

        const txsToShow = limit ? transactions.slice(0, limit) : transactions;

        txsToShow.forEach(tx => {
            const date = new Date(tx.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
            const isExpense = tx.type === 'expense' || tx.type === 'transfer_out';
            
            let iconClass = 'bx bx-money';
            if (tx.category === 'Comida') iconClass = 'bx bx-restaurant';
            else if (tx.category === 'Servicios') iconClass = 'bx bx-bulb';
            else if (tx.category === 'Transporte') iconClass = 'bx bx-car';
            else if (tx.category === 'Alquiler') iconClass = 'bx bx-home';
            else if (tx.type === 'transfer_out') iconClass = 'bx bx-send';

            const li = document.createElement('li');
            li.className = 'tx-item';
            li.innerHTML = `
                <div class="tx-info">
                    <div class="tx-icon ${isExpense ? 'expense' : 'income'}">
                        <i class='${iconClass}'></i>
                    </div>
                    <div class="tx-details">
                        <h4>${tx.description}</h4>
                        <p>${tx.category} • ${date}</p>
                    </div>
                </div>
                <div class="tx-amount ${isExpense ? 'expense' : 'income'}">
                    ${isExpense ? '-' : '+'}${formatCurrency(tx.amount)}
                </div>
            `;
            container.appendChild(li);
        });
    };

    // Filter Logic
    filterBtn.addEventListener('click', async () => {
        const query = searchInput.value.trim();
        const categoryFilter = document.getElementById('categoryFilter');
        const category = categoryFilter ? categoryFilter.value : '';
        try {
            let url = `/api/transactions/${user.id}?search=${encodeURIComponent(query)}`;
            if (category) {
                url += `&category=${encodeURIComponent(category)}`;
            }
            const response = await fetch(url);
            const data = await response.json();
            if (data.success) {
                renderTransactionsList(fullTransactionsListEl, data.transactions, null);
            }
        } catch(e) {
            console.error("Error al filtrar", e);
        }
    });

    const renderAnalyticsCharts = (transactions) => {
        const ctxSmall = document.getElementById('expensesChart').getContext('2d');
        const ctxBig = document.getElementById('bigExpensesChart').getContext('2d');
        
        const expensesByCategory = {};
        transactions.forEach(tx => {
            if (tx.type === 'expense' || tx.type === 'transfer_out') {
                expensesByCategory[tx.category] = (expensesByCategory[tx.category] || 0) + tx.amount;
            }
        });

        const labels = Object.keys(expensesByCategory);
        const data = Object.values(expensesByCategory);

        const chartConfig = {
            type: 'doughnut',
            data: {
                labels: labels.length > 0 ? labels : ['Sin gastos'],
                datasets: [{
                    data: data.length > 0 ? data : [1],
                    backgroundColor: ['#d48864', '#a67c52', '#e0c09d', '#8c5e3c', '#e56b6b'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: '#fcf9f5', font: { family: 'Outfit', size: 14 } } }
                },
                cutout: '70%'
            }
        };

        if (expensesChartInstance) expensesChartInstance.destroy();
        expensesChartInstance = new Chart(ctxSmall, chartConfig);

        if (bigExpensesChartInstance) bigExpensesChartInstance.destroy();
        bigExpensesChartInstance = new Chart(ctxBig, {
            type: 'bar',
            data: chartConfig.data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#cbbba8', font: { family: 'Outfit' } } },
                    x: { grid: { display: false }, ticks: { color: '#cbbba8', font: { family: 'Outfit', size: 14 } } }
                }
            }
        });
    };

    // --- State variables for PIN modal ---
    let pinMode = null; // 'REVEAL_CARD' or 'AUTHORIZE_TRANSFER'
    let pendingTransferTarget = null;
    let pendingTransferAmount = null;

    // --- Fast Transfer Logic with Strict Validations ---
    transferForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const targetAccount = targetAccountInput.value.trim();
        const amountStr = transferAmountInput.value.trim();
        const amount = parseFloat(amountStr);

        // Validations
        if (!targetAccount) return;
        if (isNaN(amount) || !/^\d+$/.test(amountStr) || amount <= 0) {
            transferFeedback.textContent = "Ingrese un monto válido (números enteros positivos).";
            transferFeedback.className = 'feedback-msg feedback-error show';
            return;
        }
        if (amount > currentBalance) {
            transferFeedback.textContent = "Saldo insuficiente para esta transferencia.";
            transferFeedback.className = 'feedback-msg feedback-error show';
            return;
        }

        // Switch to PIN Authorization Mode
        pendingTransferTarget = targetAccount;
        pendingTransferAmount = amount;
        pinMode = 'AUTHORIZE_TRANSFER';
        
        pinInput.value = '';
        pinModalFeedback.textContent = '';
        
        if (userPin) {
            pinModalTitle.textContent = "Autorizar Transferencia";
            pinModalDesc.textContent = `Ingresa tu PIN para transferir ${formatCurrency(amount)} a ${targetAccount}.`;
        } else {
            pinModalTitle.textContent = "Crea tu PIN de Seguridad";
            pinModalDesc.textContent = "Crea un PIN de 4 dígitos para autorizar transferencias.";
        }
        
        pinModal.classList.remove('hidden');
        setTimeout(() => pinModal.classList.add('show'), 10);
        pinInput.focus();
    });

    const executeTransfer = async (targetAccount, amount) => {
        const originalBtnText = transferBtn.innerHTML;
        transferBtn.innerHTML = '<span>Procesando...</span> <i class="bx bx-loader-alt bx-spin"></i>';
        transferBtn.disabled = true;
        transferFeedback.className = 'feedback-msg hidden';

        try {
            const response = await fetch('/api/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: user.id, targetAccount, amount })
            });

            const data = await response.json();

            if (data.success) {
                transferFeedback.textContent = data.message;
                transferFeedback.className = 'feedback-msg feedback-success show';
                transferForm.reset();
                initDashboard();
                
                setTimeout(() => { transferFeedback.className = 'feedback-msg hidden'; }, 4000);
            } else {
                transferFeedback.textContent = data.message;
                transferFeedback.className = 'feedback-msg feedback-error show';
            }
        } catch (error) {
            transferFeedback.textContent = 'Error procesando la transferencia';
            transferFeedback.className = 'feedback-msg feedback-error show';
        } finally {
            transferBtn.innerHTML = originalBtnText;
            transferBtn.disabled = false;
        }
    };

    // --- Pay Card Logic with Strict Validations ---
    payCardForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const amountStr = payCardAmountInput.value.trim();
        const amount = parseFloat(amountStr);

        if (isNaN(amount) || amount <= 0) {
            payCardFeedback.textContent = "Ingrese un monto válido a pagar.";
            payCardFeedback.className = 'feedback-msg feedback-error show';
            return;
        }
        if (amount > currentBalance) {
            payCardFeedback.textContent = "Saldo insuficiente en patrimonio para pagar la tarjeta.";
            payCardFeedback.className = 'feedback-msg feedback-error show';
            return;
        }

        const originalBtnText = payCardBtn.innerHTML;
        payCardBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i>';
        payCardBtn.disabled = true;
        payCardFeedback.className = 'feedback-msg hidden';

        try {
            const response = await fetch('/api/pay-card', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: user.id, amount })
            });

            const data = await response.json();

            if (data.success) {
                payCardFeedback.textContent = data.message;
                payCardFeedback.className = 'feedback-msg feedback-success show';
                payCardForm.reset();
                initDashboard(); // refresh all balances
                
                setTimeout(() => { payCardFeedback.className = 'feedback-msg hidden'; }, 4000);
            } else {
                payCardFeedback.textContent = data.message;
                payCardFeedback.className = 'feedback-msg feedback-error show';
            }
        } catch (error) {
            payCardFeedback.textContent = 'Error procesando el pago';
            payCardFeedback.className = 'feedback-msg feedback-error show';
        } finally {
            payCardBtn.innerHTML = originalBtnText;
            payCardBtn.disabled = false;
        }
    });

    // --- Settings & Security logic ---
    lockBtns.forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const cardType = btn.getAttribute('data-type');
            
            try {
                const response = await fetch('/api/toggle-card', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, cardType })
                });
                const data = await response.json();
                if (data.success) {
                    updateCardLockUI(cardType, data.isLocked);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                console.error('Error locking card', err);
            }
        });
    });

    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('settingsName').value.trim();
            const btn = document.getElementById('saveProfileBtn');
            btn.disabled = true;
            
            try {
                const res = await fetch('/api/update-profile', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, name })
                });
                const data = await res.json();
                
                profileFeedback.textContent = data.message;
                profileFeedback.className = `feedback-msg feedback-${data.success ? 'success' : 'error'} show`;
                if(data.success) {
                    user.name = name;
                    localStorage.setItem('nexus_user', JSON.stringify(user));
                    userNameEl.textContent = name.split(' ')[0];
                    userInitialsEl.textContent = name.charAt(0).toUpperCase();
                    cardHolderNameEls.forEach(el => el.textContent = name.toUpperCase());
                }
            } catch(e) {
                profileFeedback.textContent = "Error de conexión";
                profileFeedback.className = "feedback-msg feedback-error show";
            } finally {
                btn.disabled = false;
                setTimeout(() => profileFeedback.className = 'feedback-msg hidden', 4000);
            }
        });
    }

    if (securityForm) {
        securityForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (newPassword !== confirmPassword) {
                securityFeedback.textContent = "Las nuevas contraseñas no coinciden";
                securityFeedback.className = "feedback-msg feedback-error show";
                return;
            }
            
            const btn = document.getElementById('savePasswordBtn');
            btn.disabled = true;
            
            try {
                const res = await fetch('/api/change-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, currentPassword, newPassword })
                });
                const data = await res.json();
                
                securityFeedback.textContent = data.message;
                securityFeedback.className = `feedback-msg feedback-${data.success ? 'success' : 'error'} show`;
                if (data.success) securityForm.reset();
            } catch(e) {
                securityFeedback.textContent = "Error de conexión";
                securityFeedback.className = "feedback-msg feedback-error show";
            } finally {
                btn.disabled = false;
                setTimeout(() => securityFeedback.className = 'feedback-msg hidden', 4000);
            }
        });
    }

    if (savingsForm) {
        savingsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const direction = savingsDirection.value;
            const amount = parseFloat(savingsAmount.value);
            
            savingsSubmitBtn.disabled = true;
            savingsSubmitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i>';
            
            try {
                const res = await fetch('/api/transfer-savings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, direction, amount })
                });
                const data = await res.json();
                
                savingsFeedback.textContent = data.message;
                savingsFeedback.className = `feedback-msg feedback-${data.success ? 'success' : 'error'} show`;
                
                if (data.success) {
                    savingsForm.reset();
                    initDashboard();
                    setTimeout(() => {
                        document.getElementById('savingsModal').classList.remove('show');
                        savingsFeedback.className = 'feedback-msg hidden';
                    }, 1500);
                }
            } catch (err) {
                savingsFeedback.textContent = 'Error de conexión';
                savingsFeedback.className = 'feedback-msg feedback-error show';
            } finally {
                savingsSubmitBtn.disabled = false;
                savingsSubmitBtn.textContent = 'Confirmar';
            }
        });
    }

    if (addCardForm) {
        const addCardNumber = document.getElementById('addCardNumber');
        addCardForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const bankName = addCardBank.value;
            const cardType = addCardType.value;
            const cardNumber = addCardNumber.value;
            const balance = parseFloat(addCardBalance.value) || 0;
            const debt = parseFloat(addCardDebt.value) || 0;
            
            addCardSubmitBtn.disabled = true;
            addCardSubmitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i>';
            
            try {
                const res = await fetch('/api/add-external-card', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, bankName, cardType, cardNumber, balance, debt })
                });
                const data = await res.json();
                
                addCardFeedback.textContent = data.message;
                addCardFeedback.className = `feedback-msg feedback-${data.success ? 'success' : 'error'} show`;
                
                if (data.success) {
                    addCardForm.reset();
                    document.getElementById('addCardDebtGroup').style.display = 'none';
                    document.getElementById('addCardBalanceLabel').textContent = 'Saldo Disponible';
                    initDashboard();
                    setTimeout(() => {
                        document.getElementById('addCardModal').classList.remove('show');
                        addCardFeedback.className = 'feedback-msg hidden';
                    }, 1500);
                }
            } catch (err) {
                addCardFeedback.textContent = 'Error de conexión';
                addCardFeedback.className = 'feedback-msg feedback-error show';
            } finally {
                addCardSubmitBtn.disabled = false;
                addCardSubmitBtn.textContent = 'Añadir Tarjeta';
            }
        });
    }

    if (payCardForm) {
        payCardForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = parseFloat(payCardAmountInput.value);
            
            payCardBtn.disabled = true;
            payCardBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i>';
            
            try {
                const res = await fetch('/api/pay-card', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id, amount })
                });
                const data = await res.json();
                
                payCardFeedback.textContent = data.message;
                payCardFeedback.className = `feedback-msg feedback-${data.success ? 'success' : 'error'} show`;
                
                if (data.success) {
                    payCardForm.reset();
                    initDashboard();
                    setTimeout(() => {
                        payCardFeedback.className = 'feedback-msg hidden';
                    }, 3000);
                }
            } catch (err) {
                payCardFeedback.textContent = 'Error de conexión';
                payCardFeedback.className = 'feedback-msg feedback-error show';
            } finally {
                payCardBtn.disabled = false;
                payCardBtn.textContent = 'Pagar Crédito';
            }
        });
    }

    // --- PIN Security & Card Data Reveal ---
    const pinModal = document.getElementById('pinModal');
    const pinForm = document.getElementById('pinForm');
    const pinInput = document.getElementById('pinInput');
    const pinModalTitle = document.getElementById('pinModalTitle');
    const pinModalDesc = document.getElementById('pinModalDesc');
    const pinModalFeedback = document.getElementById('pinModalFeedback');
    const cancelPinBtn = document.getElementById('cancelPinBtn');
    
    let currentTargetCardClass = null;
    let autoHideTimer = null;

    // Check existing PIN in LocalStorage
    let userPin = localStorage.getItem('nexus_pin_' + user.id);

    document.querySelectorAll('.toggle-card-data').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const targetClass = this.getAttribute('data-target');
            const targetEl = document.querySelector(targetClass);
            
            // If already showing, hide it immediately
            if (targetEl.getAttribute('data-showing') === 'true') {
                targetEl.textContent = targetEl.getAttribute('data-hidden') || '**** **** **** ****';
                targetEl.setAttribute('data-showing', 'false');
                this.innerHTML = "<i class='bx bx-show'></i>";
                return;
            }

            // Otherwise, prompt for PIN
            pinMode = 'REVEAL_CARD';
            currentTargetCardClass = targetClass;
            // Store hidden state if not already stored
            if (!targetEl.getAttribute('data-hidden')) {
                targetEl.setAttribute('data-hidden', targetEl.textContent);
            }

            pinInput.value = '';
            pinModalFeedback.textContent = '';
            
            if (userPin) {
                pinModalTitle.textContent = "Verificación de Seguridad";
                pinModalDesc.textContent = "Ingresa tu PIN de 4 dígitos para revelar los datos.";
            } else {
                pinModalTitle.textContent = "Crea tu PIN";
                pinModalDesc.textContent = "No tienes un PIN. Crea uno nuevo de 4 dígitos para proteger tus tarjetas.";
            }
            
            pinModal.classList.remove('hidden');
            setTimeout(() => pinModal.classList.add('show'), 10);
            pinInput.focus();
        });
    });

    cancelPinBtn.addEventListener('click', () => {
        pinModal.classList.remove('show');
        setTimeout(() => pinModal.classList.add('hidden'), 300);
    });

    pinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inputValue = pinInput.value.trim();

        if (inputValue.length !== 4 || isNaN(inputValue)) {
            pinModalFeedback.textContent = "El PIN debe ser de 4 números.";
            return;
        }

        if (!userPin) {
            // Create new PIN
            userPin = inputValue;
            localStorage.setItem('nexus_pin_' + user.id, userPin);
        } else if (userPin !== inputValue) {
            // Incorrect PIN
            pinModalFeedback.textContent = "PIN incorrecto. Inténtalo de nuevo.";
            return;
        }

        // Success
        pinModal.classList.remove('show');
        setTimeout(() => pinModal.classList.add('hidden'), 300);

        if (pinMode === 'REVEAL_CARD') {
            const targetEl = document.querySelector(currentTargetCardClass);
            const btnEl = document.querySelector(`.toggle-card-data[data-target="${currentTargetCardClass}"]`);
            
            const fullNumber = targetEl.getAttribute('data-full');
            const cvv = targetEl.getAttribute('data-cvv');
            
            targetEl.innerHTML = `${fullNumber} <span style="font-size: 0.8em; color: var(--primary-color); margin-left: 10px;">CVV: ${cvv}</span>`;
            targetEl.setAttribute('data-showing', 'true');
            btnEl.innerHTML = "<i class='bx bx-hide'></i>";

            // Auto hide after 15 seconds
            if(autoHideTimer) clearTimeout(autoHideTimer);
            autoHideTimer = setTimeout(() => {
                if (targetEl.getAttribute('data-showing') === 'true') {
                    targetEl.textContent = targetEl.getAttribute('data-hidden');
                    targetEl.setAttribute('data-showing', 'false');
                    btnEl.innerHTML = "<i class='bx bx-show'></i>";
                }
            }, 15000);
        } else if (pinMode === 'AUTHORIZE_TRANSFER') {
            executeTransfer(pendingTransferTarget, pendingTransferAmount);
        }
    });

    // Logout
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('nexus_user');
        window.location.href = '/index.html';
    });

    initDashboard();
});
