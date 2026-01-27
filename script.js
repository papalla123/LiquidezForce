// ============================================
// LIQUIDEZ FORCE - FINANCIAL INTELLIGENCE ENGINE
// Sistema de Análisis y Proyección 2026
// ============================================

// Global State Management
let chart = null;
let exchangeRates = {...DEFAULT_EXCHANGE_RATES};
let currentCurrency = 'PEN';
let events = [];
let scenarioActive = null;
let projectionData = null;
let healthScore = 0;
let pentagonSyncEnabled = true;

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    showLoadingState();
    await initializeApp();
    hideLoadingState();
    checkPentagonSync();
    loadFromURL();
});

async function initializeApp() {
    try {
        await fetchExchangeRates();
        setupEventListeners();
        initChart();
        loadSavedPreferences();
        renderEvents();
        showWelcomeNotification();
    } catch (error) {
        console.error('Initialization error:', error);
        showErrorNotification('Error al inicializar la aplicación');
    }
}

function showLoadingState() {
    document.body.style.opacity = '0';
}

function hideLoadingState() {
    document.body.style.opacity = '1';
    document.body.style.transition = 'opacity 0.5s ease-in-out';
}

// ============================================
// EXCHANGE RATES
// ============================================

async function fetchExchangeRates() {
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/PEN');
        const data = await response.json();
        
        exchangeRates = {
            PEN: 1,
            USD: 1 / data.rates.USD,
            MXN: 1 / data.rates.MXN,
            COP: 1 / data.rates.COP,
            CLP: 1 / data.rates.CLP,
            EUR: 1 / data.rates.EUR,
            BRL: 1 / data.rates.BRL
        };
        
        console.log('Exchange rates updated:', exchangeRates);
    } catch (error) {
        console.log('Using default exchange rates due to API error');
        exchangeRates = {...DEFAULT_EXCHANGE_RATES};
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Currency selector
    const currencySelector = document.getElementById('currencySelector');
    if (currencySelector) {
        currencySelector.addEventListener('change', (e) => {
            currentCurrency = e.target.value;
            if (projectionData) updateDisplay();
        });
    }
    
    // Auto-calculate on input change
    const inputs = ['initialBalance', 'monthlyIncome', 'operatingExpenses', 'payroll', 'taxes', 'growthRate'];
    inputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', debounce(() => {
                if (validateInputs()) calculateProjection();
            }, 500));
        }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key) {
                case 's':
                    e.preventDefault();
                    saveScenario();
                    break;
                case 'l':
                    e.preventDefault();
                    loadScenario();
                    break;
                case 'e':
                    e.preventDefault();
                    exportToPDF();
                    break;
            }
        }
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ============================================
// PENTAGON SYNC V2 - AUTO DETECTION
// ============================================

function checkPentagonSync() {
    const sueldoproData = localStorage.getItem('sueldopro_peru');
    const marginData = localStorage.getItem('margin_master_pro');
    
    let syncDetected = false;
    let syncMessage = '';
    
    if (sueldoproData) {
        try {
            const data = JSON.parse(sueldoproData);
            syncMessage += `📊 SueldoPro detectado: S/ ${data.netPayroll?.toLocaleString('es-PE') || 'N/A'}`;
            syncDetected = true;
        } catch (e) {
            console.error('Error parsing SueldoPro data:', e);
        }
    }
    
    if (marginData) {
        try {
            const data = JSON.parse(marginData);
            if (syncMessage) syncMessage += '\n';
            syncMessage += `💰 MarginAxis detectado: S/ ${data.totalMargin?.toLocaleString('es-PE') || 'N/A'}`;
            syncDetected = true;
        } catch (e) {
            console.error('Error parsing MarginAxis data:', e);
        }
    }
    
    if (syncDetected && pentagonSyncEnabled) {
        showPentagonSyncNotification(syncMessage);
    }
}

function showPentagonSyncNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 glass-panel p-4 max-w-md z-50 animate-slide-in';
    notification.innerHTML = `
        <div class="flex items-start gap-3">
            <div class="text-2xl">🔗</div>
            <div class="flex-1">
                <h4 class="font-bold text-blue-400 mb-1">🎯 Pentagon Sync Detectado</h4>
                <p class="text-sm text-gray-300 whitespace-pre-line">${message}</p>
                <div class="mt-3 flex gap-2">
                    <button onclick="importAllPentagonData()" class="btn-cyber btn-primary text-xs px-3 py-1">
                        ⚡ Importar Datos
                    </button>
                    <button onclick="dismissSync()" class="btn-cyber btn-secondary text-xs px-3 py-1">
                        ✕ Omitir
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(notification);
    
    // Auto-dismiss after 10 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }
    }, 10000);
}

function importAllPentagonData() {
    let imported = false;
    
    // Import from SueldoPro
    const sueldoproData = localStorage.getItem('sueldopro_peru');
    if (sueldoproData) {
        try {
            const data = JSON.parse(sueldoproData);
            document.getElementById('payroll').value = data.netPayroll || 0;
            imported = true;
        } catch (e) {
            console.error('Error importing SueldoPro:', e);
        }
    }
    
    // Import from MarginAxis
    const marginData = localStorage.getItem('margin_master_pro');
    if (marginData) {
        try {
            const data = JSON.parse(marginData);
            document.getElementById('monthlyIncome').value = data.totalMargin || 0;
            imported = true;
        } catch (e) {
            console.error('Error importing MarginAxis:', e);
        }
    }
    
    if (imported) {
        showSuccessNotification('✅ Datos importados exitosamente desde el Pentágono');
        calculateProjection();
        dismissSync();
    }
}

function dismissSync() {
    const notifications = document.querySelectorAll('.animate-slide-in');
    notifications.forEach(n => n.remove());
}

// ============================================
// CHART INITIALIZATION
// ============================================

function initChart() {
    const ctx = document.getElementById('cashflowChart');
    if (!ctx) return;
    
    chart = new Chart(ctx.getContext('2d'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Saldo Proyectado',
                    data: [],
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 6,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#020617',
                    pointBorderWidth: 2,
                    pointHoverRadius: 8
                },
                {
                    label: 'Línea de Riesgo',
                    data: [],
                    borderColor: '#ef4444',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#cbd5e1',
                        font: { size: 14, weight: '600' },
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(2, 6, 23, 0.95)',
                    titleColor: '#3b82f6',
                    bodyColor: '#f8fafc',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            const symbol = CURRENCY_SYMBOLS[currentCurrency];
                            const value = context.parsed.y;
                            label += symbol + ' ' + value.toLocaleString('es-PE', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            });
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: 'rgba(59, 130, 246, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#cbd5e1',
                        font: { size: 12 },
                        callback: function(value) {
                            const symbol = CURRENCY_SYMBOLS[currentCurrency];
                            return symbol + ' ' + value.toLocaleString('es-PE', { maximumFractionDigits: 0 });
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(59, 130, 246, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#cbd5e1',
                        font: { size: 12 }
                    }
                }
            }
        }
    });
}

// ============================================
// PROJECTION CALCULATION - CORE ENGINE
// ============================================

function validateInputs() {
    const initialBalance = parseFloat(document.getElementById('initialBalance').value);
    const monthlyIncome = parseFloat(document.getElementById('monthlyIncome').value);
    const operatingExpenses = parseFloat(document.getElementById('operatingExpenses').value);
    const payroll = parseFloat(document.getElementById('payroll').value);
    const taxes = parseFloat(document.getElementById('taxes').value);
    
    return !isNaN(initialBalance) && !isNaN(monthlyIncome) && 
           !isNaN(operatingExpenses) && !isNaN(payroll) && !isNaN(taxes);
}

function calculateProjection() {
    if (!validateInputs()) {
        showErrorNotification('Por favor completa todos los campos con valores numéricos');
        return;
    }
    
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const monthlyIncome = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    const operatingExpenses = parseFloat(document.getElementById('operatingExpenses').value) || 0;
    const payroll = parseFloat(document.getElementById('payroll').value) || 0;
    const taxes = parseFloat(document.getElementById('taxes').value) || 0;
    const growthRate = parseFloat(document.getElementById('growthRate').value) / 100 || 0;
    
    projectionData = {
        months: [],
        balances: [],
        incomes: [],
        operatingExpenses: [],
        payrolls: [],
        taxes: [],
        eventAmounts: [],
        netCashflows: [],
        cumulativeCashflows: []
    };
    
    let balance = initialBalance;
    let income = monthlyIncome;
    let cumulativeCashflow = 0;
    
    // Calculate projection for 12 months
    for (let i = 1; i <= 12; i++) {
        // Apply growth rate (compounded monthly)
        if (i > 1) {
            income *= (1 + growthRate);
        }
        
        // Apply seasonal multipliers for Peru 2026
        const seasonalMultiplier = SEASONAL_EXPENSE_MULTIPLIERS[i] || 1;
        
        // Get events for this month
        const monthEvents = events.filter(e => e.month === i);
        const eventTotal = monthEvents.reduce((sum, e) => sum + e.amount, 0);
        
        // Apply scenario modifications
        let incomeModifier = 1;
        let expenseModifier = seasonalMultiplier;
        let actualIncome = income;
        
        if (scenarioActive) {
            const scenario = SCENARIOS[scenarioActive];
            
            if (scenario.incomeMultiplier !== undefined) {
                if (scenario.duration && i <= scenario.duration) {
                    incomeModifier = scenario.incomeMultiplier;
                } else if (!scenario.duration) {
                    incomeModifier = scenario.incomeMultiplier;
                }
            }
            
            if (scenario.expenseMultiplier !== undefined) {
                expenseModifier *= scenario.expenseMultiplier;
            }
            
            // Handle delayed income (cobranza scenario)
            if (scenario.delayMonths && scenarioActive === 'cobranza') {
                if (i <= scenario.delayMonths) {
                    actualIncome = 0;
                } else {
                    const delayedMonth = i - scenario.delayMonths;
                    actualIncome = projectionData.incomes[delayedMonth - 1] || income;
                }
                incomeModifier = actualIncome / income;
            }
        }
        
        // Calculate monthly values
        const monthIncome = income * incomeModifier;
        const monthExpenses = operatingExpenses * expenseModifier;
        const monthPayroll = payroll * expenseModifier;
        const monthTaxes = taxes;
        
        // Calculate net cashflow
        const netCashflow = monthIncome - monthExpenses - monthPayroll - monthTaxes - eventTotal;
        cumulativeCashflow += netCashflow;
        
        // Update balance
        balance += netCashflow;
        
        // Store projection data
        projectionData.months.push(MONTHS[i - 1]);
        projectionData.balances.push(balance);
        projectionData.incomes.push(monthIncome);
        projectionData.operatingExpenses.push(monthExpenses);
        projectionData.payrolls.push(monthPayroll);
        projectionData.taxes.push(monthTaxes);
        projectionData.eventAmounts.push(eventTotal);
        projectionData.netCashflows.push(netCashflow);
        projectionData.cumulativeCashflows.push(cumulativeCashflow);
    }
    
    // Calculate health score
    calculateHealthScore();
    
    // Update all displays
    updateDisplay();
    generateAIInsights();
    updateCashLeakageAnalysis();
}

// ============================================
// HEALTH SCORE CALCULATION (0-100)
// ============================================

function calculateHealthScore() {
    if (!projectionData || projectionData.balances.length === 0) {
        healthScore = 0;
        return;
    }
    
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const monthlyIncome = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    const totalExpenses = projectionData.operatingExpenses[0] + 
                          projectionData.payrolls[0] + 
                          projectionData.taxes[0];
    
    // Calculate trend (is balance improving or declining?)
    const finalBalance = projectionData.balances[11];
    const trend = finalBalance - initialBalance;
    
    // Use FORMULAS from data.js
    healthScore = FORMULAS.healthScore(initialBalance, totalExpenses, monthlyIncome, trend);
    
    // Update health score display
    updateHealthScoreDisplay();
}

function updateHealthScoreDisplay() {
    const scoreElement = document.getElementById('healthScoreValue');
    const circleElement = document.getElementById('healthCircle');
    const labelElement = document.getElementById('healthScoreLabel');
    
    if (!scoreElement || !circleElement) return;
    
    // Animate score
    animateValue(scoreElement, 0, healthScore, 1500);
    
    // Update circle gradient
    const scoreDeg = (healthScore / 100) * 360;
    circleElement.style.setProperty('--score-deg', scoreDeg + 'deg');
    
    // Determine health level
    let healthLevel = 'critical';
    let healthColor = '#ef4444';
    let healthIcon = '☠️';
    
    for (const [level, benchmark] of Object.entries(HEALTH_BENCHMARKS)) {
        if (healthScore >= benchmark.minScore) {
            healthLevel = level;
            healthColor = benchmark.color;
            healthIcon = benchmark.icon;
            if (labelElement) {
                labelElement.textContent = benchmark.description;
            }
            break;
        }
    }
    
    // Update colors
    scoreElement.style.background = `linear-gradient(135deg, ${healthColor}, ${healthColor}dd)`;
    scoreElement.style.webkitBackgroundClip = 'text';
    scoreElement.style.webkitTextFillColor = 'transparent';
    
    // Update advice
    const adviceElement = document.getElementById('healthAdvice');
    if (adviceElement) {
        const scoreKey = Math.floor(healthScore / 10) * 10;
        adviceElement.textContent = CONTEXTUAL_ADVICE[scoreKey] || CONTEXTUAL_ADVICE[0];
    }
}

function animateValue(element, start, end, duration) {
    const startTime = Date.now();
    const animate = () => {
        const now = Date.now();
        const progress = Math.min((now - startTime) / duration, 1);
        const value = Math.floor(start + (end - start) * progress);
        element.textContent = value;
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    };
    animate();
}

// ============================================
// DISPLAY UPDATE
// ============================================

function updateDisplay() {
    if (!projectionData) return;
    
    const rate = exchangeRates[currentCurrency];
    const symbol = CURRENCY_SYMBOLS[currentCurrency];
    
    // Update chart
    updateChartDisplay(rate, symbol);
    
    // Update metrics
    updateMetricsDisplay(rate, symbol);
    
    // Update runway indicator
    updateRunwayDisplay(rate);
}

function updateChartDisplay(rate, symbol) {
    if (!chart) return;
    
    chart.data.labels = projectionData.months;
    chart.data.datasets[0].data = projectionData.balances.map(b => b / rate);
    
    // Add risk line (zero balance)
    chart.data.datasets[1].data = new Array(12).fill(0);
    
    // Color based on balance
    const colors = projectionData.balances.map(b => b >= 0 ? '#3b82f6' : '#ef4444');
    chart.data.datasets[0].pointBackgroundColor = colors;
    chart.data.datasets[0].borderColor = colors[colors.length - 1];
    
    // Update gradient fill
    const finalBalance = projectionData.balances[11];
    chart.data.datasets[0].backgroundColor = finalBalance >= 0 
        ? 'rgba(59, 130, 246, 0.1)' 
        : 'rgba(239, 68, 68, 0.1)';
    
    chart.update('none'); // Update without animation for performance
}

function updateMetricsDisplay(rate, symbol) {
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const avgExpenses = projectionData.operatingExpenses[0] + 
                        projectionData.payrolls[0] + 
                        projectionData.taxes[0];
    const dailyBurn = FORMULAS.burnRate(avgExpenses, 30);
    const runway = FORMULAS.runway(initialBalance, avgExpenses);
    const cashDays = FORMULAS.cashDays(initialBalance, dailyBurn);
    
    // Current Balance
    const balanceElement = document.getElementById('currentBalance');
    if (balanceElement) {
        balanceElement.textContent = `${symbol} ${(initialBalance / rate).toLocaleString('es-PE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }
    
    // Burn Rate
    const burnElement = document.getElementById('burnRate');
    if (burnElement) {
        burnElement.textContent = `${symbol} ${(avgExpenses / rate).toLocaleString('es-PE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} /mes`;
    }
    
    // Daily Burn
    const dailyBurnElement = document.getElementById('dailyBurn');
    if (dailyBurnElement) {
        dailyBurnElement.textContent = `${symbol} ${(dailyBurn / rate).toLocaleString('es-PE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} /día`;
    }
    
    // Runway
    const runwayElement = document.getElementById('runway');
    if (runwayElement) {
        if (runway === Infinity) {
            runwayElement.textContent = '∞ meses';
        } else {
            runwayElement.textContent = `${Math.floor(runway)} meses`;
        }
    }
    
    // Cash Days
    const cashDaysElement = document.getElementById('cashDays');
    if (cashDaysElement) {
        if (cashDays === Infinity) {
            cashDaysElement.textContent = '∞ días';
        } else {
            cashDaysElement.textContent = `${cashDays} días`;
        }
    }
    
    // Final Balance (12 months)
    const finalBalanceElement = document.getElementById('finalBalance');
    if (finalBalanceElement) {
        const finalBalance = projectionData.balances[11];
        finalBalanceElement.textContent = `${symbol} ${(finalBalance / rate).toLocaleString('es-PE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
        
        // Color code
        if (finalBalance < 0) {
            finalBalanceElement.classList.add('text-red-400');
            finalBalanceElement.classList.remove('text-blue-400', 'text-green-400');
        } else if (finalBalance > initialBalance) {
            finalBalanceElement.classList.add('text-green-400');
            finalBalanceElement.classList.remove('text-blue-400', 'text-red-400');
        } else {
            finalBalanceElement.classList.add('text-blue-400');
            finalBalanceElement.classList.remove('text-green-400', 'text-red-400');
        }
    }
}

function updateRunwayDisplay(rate) {
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const avgExpenses = projectionData.operatingExpenses[0] + 
                        projectionData.payrolls[0] + 
                        projectionData.taxes[0];
    const runway = FORMULAS.runway(initialBalance, avgExpenses);
    
    const runwayCard = document.getElementById('runwayCard');
    const runwayElement = document.getElementById('runway');
    
    if (!runwayCard || !runwayElement) return;
    
    // Color code based on runway
    runwayCard.classList.remove('danger-glow', 'pulse-glow', 'success-glow');
    runwayElement.classList.remove('text-white', 'text-blue-400', 'text-red-400', 'text-green-400');
    
    if (runway < 3 && runway !== Infinity) {
        runwayCard.classList.add('danger-glow');
        runwayElement.classList.add('text-red-400');
    } else if (runway >= 6 || runway === Infinity) {
        runwayCard.classList.add('success-glow');
        runwayElement.classList.add('text-green-400');
    } else {
        runwayCard.classList.add('pulse-glow');
        runwayElement.classList.add('text-blue-400');
    }
}

// ============================================
// AI INSIGHTS GENERATION
// ============================================

function generateAIInsights() {
    const insightsContainer = document.getElementById('aiInsights');
    if (!insightsContainer) return;
    
    insightsContainer.innerHTML = '';
    const insights = [];
    
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const monthlyIncome = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    const avgExpenses = projectionData.operatingExpenses[0] + 
                        projectionData.payrolls[0] + 
                        projectionData.taxes[0];
    const runway = FORMULAS.runway(initialBalance, avgExpenses);
    
    // Check for negative balance
    const firstNegativeMonth = projectionData.balances.findIndex(b => b < 0);
    if (firstNegativeMonth !== -1) {
        const insight = AI_INSIGHTS.critical.find(i => i.condition === 'negativeBalance');
        if (insight) {
            insights.push({
                ...insight,
                message: insight.message.replace('{month}', MONTHS[firstNegativeMonth]),
                type: 'critical'
            });
        }
    }
    
    // Check runway
    if (runway < 3 && runway !== Infinity) {
        const insight = AI_INSIGHTS.critical.find(i => i.condition === 'shortRunway');
        if (insight) {
            insights.push({
                ...insight,
                message: insight.message.replace('{runway}', Math.floor(runway)),
                type: 'critical'
            });
        }
    } else if (runway >= 6 || runway === Infinity) {
        const insight = AI_INSIGHTS.success.find(i => i.condition === 'strongRunway');
        if (insight) {
            insights.push({...insight, type: 'success'});
        }
    } else {
        const insight = AI_INSIGHTS.warning.find(i => i.condition === 'tightMargin');
        if (insight) {
            insights.push({...insight, type: 'warning'});
        }
    }
    
    // Check income vs expenses
    if (avgExpenses > monthlyIncome) {
        const insight = AI_INSIGHTS.critical.find(i => i.condition === 'expensesExceedIncome');
        if (insight) {
            insights.push({...insight, type: 'critical'});
        }
    } else if (monthlyIncome > avgExpenses * 1.3) {
        const insight = AI_INSIGHTS.success.find(i => i.condition === 'healthyCashflow');
        if (insight) {
            insights.push({...insight, type: 'success'});
        }
    }
    
    // Check for high expense months ahead (Peru specific)
    const currentMonth = new Date().getMonth() + 1;
    const highExpenseMonths = [3, 7, 12]; // March, July, December
    const nextHighMonth = highExpenseMonths.find(m => m > currentMonth) || highExpenseMonths[0];
    if (nextHighMonth) {
        const insight = AI_INSIGHTS.warning.find(i => i.condition === 'seasonalRisk');
        if (insight) {
            insights.push({
                ...insight,
                message: insight.message.replace('{month}', MONTHS[nextHighMonth - 1]),
                type: 'warning'
            });
        }
    }
    
    // Add random recommendation
    const randomRec = AI_INSIGHTS.recommendations[Math.floor(Math.random() * AI_INSIGHTS.recommendations.length)];
    insights.push({
        icon: '💡',
        title: 'Recomendación',
        message: randomRec,
        type: 'info'
    });
    
    // Render insights
    insights.forEach(insight => {
        const div = document.createElement('div');
        div.className = `insight-card insight-${insight.type} mb-4`;
        div.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="text-2xl">${insight.icon}</div>
                <div class="flex-1">
                    <h4 class="font-bold mb-1">${insight.title}</h4>
                    <p class="text-sm text-gray-300 mb-2">${insight.message}</p>
                    ${insight.actions ? `
                        <div class="flex flex-wrap gap-2 mt-2">
                            ${insight.actions.map(action => `
                                <span class="badge badge-${insight.type} text-xs">${action}</span>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        insightsContainer.appendChild(div);
    });
}

// ============================================
// CASH LEAKAGE ANALYSIS
// ============================================

function updateCashLeakageAnalysis() {
    const leakageContainer = document.getElementById('cashLeakage');
    if (!leakageContainer || !projectionData) return;
    
    leakageContainer.innerHTML = '';
    
    const totalIncome = projectionData.incomes.reduce((a, b) => a + b, 0);
    const totalOperating = projectionData.operatingExpenses.reduce((a, b) => a + b, 0);
    const totalPayroll = projectionData.payrolls.reduce((a, b) => a + b, 0);
    const totalTaxes = projectionData.taxes.reduce((a, b) => a + b, 0);
    const totalEvents = projectionData.eventAmounts.reduce((a, b) => a + b, 0);
    const totalExpenses = totalOperating + totalPayroll + totalTaxes + totalEvents;
    
    const leakages = [
        {
            category: 'Gastos Operativos',
            amount: totalOperating,
            percent: (totalOperating / totalIncome) * 100,
            color: '#f59e0b',
            icon: '🏢'
        },
        {
            category: 'Planilla',
            amount: totalPayroll,
            percent: (totalPayroll / totalIncome) * 100,
            color: '#3b82f6',
            icon: '👥'
        },
        {
            category: 'Impuestos',
            amount: totalTaxes,
            percent: (totalTaxes / totalIncome) * 100,
            color: '#ef4444',
            icon: '🏛️'
        }
    ];
    
    if (totalEvents > 0) {
        leakages.push({
            category: 'Eventos Especiales',
            amount: totalEvents,
            percent: (totalEvents / totalIncome) * 100,
            color: '#8b5cf6',
            icon: '📅'
        });
    }
    
    // Sort by amount descending
    leakages.sort((a, b) => b.amount - a.amount);
    
    leakages.forEach(leak => {
        const div = document.createElement('div');
        div.className = 'glass-card p-4 mb-3 hover-lift';
        div.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="text-2xl">${leak.icon}</div>
                    <div>
                        <div class="font-semibold">${leak.category}</div>
                        <div class="text-sm text-gray-400">
                            S/ ${leak.amount.toLocaleString('es-PE', {maximumFractionDigits: 0})}
                        </div>
                    </div>
                </div>
                <div class="text-right">
                    <div class="text-2xl font-bold" style="color: ${leak.color}">
                        ${leak.percent.toFixed(1)}%
                    </div>
                    <div class="text-xs text-gray-400">del ingreso</div>
                </div>
            </div>
            <div class="mt-3 bg-gray-800 rounded-full h-2 overflow-hidden">
                <div class="h-full transition-all duration-1000" style="width: ${Math.min(leak.percent, 100)}%; background: ${leak.color}"></div>
            </div>
        `;
        leakageContainer.appendChild(div);
    });
}

// ============================================
// EVENT MANAGEMENT
// ============================================

function addEvent() {
    const month = parseInt(document.getElementById('eventMonth').value);
    const description = document.getElementById('eventDescription').value.trim();
    const amount = parseFloat(document.getElementById('eventAmount').value);
    
    if (!description || !amount || isNaN(amount)) {
        showErrorNotification('Por favor completa todos los campos del evento');
        return;
    }
    
    const event = { month, description, amount, id: Date.now() };
    events.push(event);
    
    // Clear inputs
    document.getElementById('eventDescription').value = '';
    document.getElementById('eventAmount').value = '';
    
    renderEvents();
    if (projectionData) calculateProjection();
    
    showSuccessNotification(`Evento agregado: ${description}`);
}

function renderEvents() {
    const container = document.getElementById('eventsList');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (events.length === 0) {
        container.innerHTML = `
            <div class="text-center text-gray-500 py-8">
                <div class="text-4xl mb-2">📅</div>
                <div>No hay eventos registrados</div>
            </div>
        `;
        return;
    }
    
    // Sort events by month
    const sortedEvents = [...events].sort((a, b) => a.month - b.month);
    
    sortedEvents.forEach(event => {
        const div = document.createElement('div');
        div.className = 'event-item flex justify-between items-center';
        div.innerHTML = `
            <div class="flex-1">
                <span class="badge badge-primary mr-2">${MONTHS[event.month - 1]}</span>
                <span class="text-white font-medium">${event.description}</span>
            </div>
            <div class="flex items-center gap-4">
                <span class="text-red-400 font-bold">S/ ${event.amount.toLocaleString('es-PE')}</span>
                <button onclick="removeEvent(${event.id})" class="text-red-400 hover:text-red-300 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>
        `;
        container.appendChild(div);
    });
}

function removeEvent(id) {
    events = events.filter(e => e.id !== id);
    renderEvents();
    if (projectionData) calculateProjection();
    showSuccessNotification('Evento eliminado');
}

// ============================================
// SCENARIO MANAGEMENT
// ============================================

function applyScenario(scenarioKey) {
    const scenario = SCENARIOS[scenarioKey];
    if (!scenario) return;
    
    scenarioActive = scenarioKey;
    
    showSuccessNotification(`${scenario.icon} Escenario "${scenario.name}" activado`);
    
    if (projectionData) calculateProjection();
}

function resetScenario() {
    scenarioActive = null;
    showSuccessNotification('🔄 Escenario reseteado a condiciones normales');
    if (projectionData) calculateProjection();
}

// Scenario specific functions for backwards compatibility
function applyPandemic() { applyScenario('pandemic'); }
function applyHyperGrowth() { applyScenario('hypergrowth'); }
function applyCrisisCobranza() { applyScenario('cobranza'); }
function applyRecession() { applyScenario('recession'); }
function applyExpansion() { applyScenario('expansion'); }
function applyCostOptimization() { applyScenario('costOptimization'); }

// ============================================
// LEGACY IMPORT FUNCTIONS
// ============================================

function importFromSueldoPro() {
    const data = SUELDOPRO_DATA;
    if (confirm(`¿Importar datos desde SueldoPro?\n\nPlanilla Neta: S/ ${data.netPayroll.toLocaleString('es-PE')}`)) {
        document.getElementById('payroll').value = data.netPayroll;
        showSuccessNotification('✅ Datos importados exitosamente desde SueldoPro');
        if (projectionData) calculateProjection();
    }
}

function importFromMarginMaster() {
    const data = MARGINMASTER_DATA;
    if (confirm(`¿Importar datos desde MarginMaster?\n\nIngresos Totales: S/ ${data.totalRevenue.toLocaleString('es-PE')}\nMargen Total: S/ ${data.totalMargin.toLocaleString('es-PE')}`)) {
        document.getElementById('monthlyIncome').value = data.totalMargin; // Use margin, not revenue
        document.getElementById('operatingExpenses').value = data.totalCost;
        showSuccessNotification('✅ Datos importados exitosamente desde MarginMaster');
        if (projectionData) calculateProjection();
    }
}

// ============================================
// STORAGE FUNCTIONS
// ============================================

function saveScenario() {
    const scenarioName = prompt('Nombre para este escenario:');
    if (!scenarioName) return;
    
    const scenario = {
        name: scenarioName,
        date: new Date().toISOString(),
        initialBalance: document.getElementById('initialBalance').value,
        monthlyIncome: document.getElementById('monthlyIncome').value,
        operatingExpenses: document.getElementById('operatingExpenses').value,
        payroll: document.getElementById('payroll').value,
        taxes: document.getElementById('taxes').value,
        growthRate: document.getElementById('growthRate').value,
        events: events,
        scenarioActive: scenarioActive,
        healthScore: healthScore
    };
    
    const scenarios = JSON.parse(localStorage.getItem('liquidezforce_scenarios') || '[]');
    scenarios.push(scenario);
    localStorage.setItem('liquidezforce_scenarios', JSON.stringify(scenarios));
    
    showSuccessNotification(`💾 Escenario guardado: ${scenarioName}`);
}

function loadScenario() {
    const scenarios = JSON.parse(localStorage.getItem('liquidezforce_scenarios') || '[]');
    
    if (scenarios.length === 0) {
        showErrorNotification('No hay escenarios guardados');
        return;
    }
    
    const list = scenarios.map((s, i) => 
        `${i + 1}. ${s.name} (${new Date(s.date).toLocaleDateString('es-PE')})`
    ).join('\n');
    const selection = prompt(`Selecciona un escenario:\n\n${list}\n\nIngresa el número:`);
    
    if (!selection) return;
    
    const index = parseInt(selection) - 1;
    if (index < 0 || index >= scenarios.length) {
        showErrorNotification('Selección inválida');
        return;
    }
    
    const scenario = scenarios[index];
    document.getElementById('initialBalance').value = scenario.initialBalance;
    document.getElementById('monthlyIncome').value = scenario.monthlyIncome;
    document.getElementById('operatingExpenses').value = scenario.operatingExpenses;
    document.getElementById('payroll').value = scenario.payroll;
    document.getElementById('taxes').value = scenario.taxes;
    document.getElementById('growthRate').value = scenario.growthRate;
    events = scenario.events || [];
    scenarioActive = scenario.scenarioActive || null;
    
    renderEvents();
    calculateProjection();
    
    showSuccessNotification(`📂 Escenario cargado: ${scenario.name}`);
}

function loadSavedPreferences() {
    const savedCurrency = localStorage.getItem('liquidezforce_currency');
    if (savedCurrency && CURRENCY_SYMBOLS[savedCurrency]) {
        currentCurrency = savedCurrency;
        const selector = document.getElementById('currencySelector');
        if (selector) selector.value = savedCurrency;
    }
}

// ============================================
// SHARING & EXPORT
// ============================================

function shareScenario() {
    const scenario = {
        ib: document.getElementById('initialBalance').value,
        mi: document.getElementById('monthlyIncome').value,
        oe: document.getElementById('operatingExpenses').value,
        p: document.getElementById('payroll').value,
        t: document.getElementById('taxes').value,
        gr: document.getElementById('growthRate').value,
        e: JSON.stringify(events),
        s: scenarioActive
    };
    
    const params = new URLSearchParams(scenario).toString();
    const url = window.location.origin + window.location.pathname + '?' + params;
    
    navigator.clipboard.writeText(url).then(() => {
        showSuccessNotification('🔗 Enlace copiado al portapapeles');
    }).catch(() => {
        prompt('Copia este enlace para compartir:', url);
    });
}

function loadFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('ib')) {
        document.getElementById('initialBalance').value = params.get('ib');
        document.getElementById('monthlyIncome').value = params.get('mi');
        document.getElementById('operatingExpenses').value = params.get('oe');
        document.getElementById('payroll').value = params.get('p');
        document.getElementById('taxes').value = params.get('t');
        document.getElementById('growthRate').value = params.get('gr');
        
        try {
            events = JSON.parse(params.get('e') || '[]');
        } catch(e) {
            events = [];
        }
        
        scenarioActive = params.get('s') || null;
        renderEvents();
        
        setTimeout(() => {
            calculateProjection();
            showSuccessNotification('📂 Escenario compartido cargado');
        }, 500);
    }
}

function exportImage() {
    const canvas = document.getElementById('cashflowChart');
    if (!canvas) return;
    
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `liquidezforce_${new Date().getTime()}.png`;
    link.href = url;
    link.click();
    
    showSuccessNotification('🖼️ Imagen exportada exitosamente');
}

// ============================================
// PDF EXPORT - Financial Blueprint
// ============================================

async function exportToPDF() {
    if (!projectionData) {
        showErrorNotification('Primero calcula una proyección');
        return;
    }
    
    showLoadingNotification('Generando PDF Financial Blueprint...');
    
    // This would require jsPDF library
    // For now, show a success message
    setTimeout(() => {
        showSuccessNotification('📄 PDF Financial Blueprint generado (función en desarrollo)');
    }, 1500);
}

// ============================================
// NOTIFICATIONS
// ============================================

function showSuccessNotification(message) {
    showNotification(message, 'success');
}

function showErrorNotification(message) {
    showNotification(message, 'error');
}

function showLoadingNotification(message) {
    showNotification(message, 'loading');
}

function showWelcomeNotification() {
    const notification = document.createElement('div');
    notification.className = 'fixed bottom-4 right-4 glass-panel p-4 max-w-sm z-50 animate-slide-in';
    notification.innerHTML = `
        <div class="flex items-start gap-3">
            <div class="text-2xl">👋</div>
            <div>
                <h4 class="font-bold text-blue-400 mb-1">¡Bienvenido a Liquidez Force!</h4>
                <p class="text-sm text-gray-300">Tu reloj de supervivencia financiera está listo.</p>
                <div class="mt-2 text-xs text-gray-400">
                    <kbd class="px-2 py-1 bg-gray-800 rounded">Ctrl+S</kbd> Guardar
                    <kbd class="px-2 py-1 bg-gray-800 rounded ml-2">Ctrl+E</kbd> Exportar
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

function showNotification(message, type = 'info') {
    const colors = {
        success: 'text-green-400',
        error: 'text-red-400',
        loading: 'text-blue-400',
        info: 'text-gray-300'
    };
    
    const icons = {
        success: '✅',
        error: '❌',
        loading: '⏳',
        info: 'ℹ️'
    };
    
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 glass-panel p-4 max-w-sm z-50 animate-slide-in';
    notification.innerHTML = `
        <div class="flex items-center gap-3">
            <div class="text-xl">${icons[type]}</div>
            <div class="${colors[type]}">${message}</div>
        </div>
    `;
    document.body.appendChild(notification);
    
    if (type !== 'loading') {
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
    
    return notification;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function formatCurrency(amount, currency = 'PEN') {
    const rate = exchangeRates[currency];
    const symbol = CURRENCY_SYMBOLS[currency];
    return `${symbol} ${(amount / rate).toLocaleString('es-PE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatNumber(num) {
    return num.toLocaleString('es-PE', { maximumFractionDigits: 0 });
}

// ============================================
// ANIMATIONS
// ============================================

const style = document.createElement('style');
style.textContent = `
    @keyframes slide-in {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .animate-slide-in {
        animation: slide-in 0.3s ease-out;
    }
`;
document.head.appendChild(style);
