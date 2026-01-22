// Global State
let chart = null;
let exchangeRates = {...DEFAULT_EXCHANGE_RATES};
let currentCurrency = 'PEN';
let events = [];
let scenarioActive = null;
let projectionData = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await fetchExchangeRates();
    setupEventListeners();
    initChart();
});

async function fetchExchangeRates() {
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/PEN');
        const data = await response.json();
        exchangeRates = {
            PEN: 1,
            USD: 1 / data.rates.USD,
            MXN: 1 / data.rates.MXN,
            COP: 1 / data.rates.COP,
            CLP: 1 / data.rates.CLP
        };
    } catch (error) {
        console.log('Using default exchange rates');
        exchangeRates = {...DEFAULT_EXCHANGE_RATES};
    }
}

function setupEventListeners() {
    document.getElementById('currencySelector').addEventListener('change', (e) => {
        currentCurrency = e.target.value;
        if (projectionData) updateDisplay();
    });
}

function initChart() {
    const ctx = document.getElementById('cashflowChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Saldo Proyectado',
                data: [],
                borderColor: '#34d399',
                backgroundColor: 'rgba(52, 211, 153, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: '#34d399',
                pointBorderColor: '#0f172a',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#94a3b8', font: { size: 14 } }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#34d399',
                    bodyColor: '#e2e8f0',
                    borderColor: '#34d399',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            const symbol = CURRENCY_SYMBOLS[currentCurrency];
                            label += symbol + ' ' + context.parsed.y.toLocaleString('es-PE', {minimumFractionDigits: 2});
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: { color: 'rgba(52, 211, 153, 0.1)' },
                    ticks: { 
                        color: '#94a3b8',
                        callback: function(value) {
                            const symbol = CURRENCY_SYMBOLS[currentCurrency];
                            return symbol + ' ' + value.toLocaleString('es-PE');
                        }
                    }
                },
                x: {
                    grid: { color: 'rgba(52, 211, 153, 0.1)' },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
}

function calculateProjection() {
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
        eventAmounts: []
    };

    let balance = initialBalance;
    let income = monthlyIncome;

    for (let i = 1; i <= 12; i++) {
        // Apply growth rate
        if (i > 1) income *= (1 + growthRate);

        // Get events for this month
        const monthEvents = events.filter(e => e.month === i);
        const eventTotal = monthEvents.reduce((sum, e) => sum + e.amount, 0);

        // Apply scenario modifications
        let incomeModifier = 1;
        let expenseModifier = 1;
        let actualIncome = income;

        if (scenarioActive === 'pandemic' && i <= 3) {
            incomeModifier = 0;
        }
        if (scenarioActive === 'hypergrowth') {
            incomeModifier = 2;
            expenseModifier = 1.3;
        }
        if (scenarioActive === 'cobranza') {
            if (i <= 2) {
                actualIncome = 0;
            } else {
                actualIncome = projectionData.incomes[i - 3] || income;
            }
            incomeModifier = actualIncome / income;
        }

        const monthIncome = income * incomeModifier;
        const monthExpenses = operatingExpenses * expenseModifier;
        const monthPayroll = payroll * expenseModifier;
        const monthTaxes = taxes;

        balance += monthIncome - monthExpenses - monthPayroll - monthTaxes - eventTotal;

        projectionData.months.push(`Mes ${i}`);
        projectionData.balances.push(balance);
        projectionData.incomes.push(monthIncome);
        projectionData.operatingExpenses.push(monthExpenses);
        projectionData.payrolls.push(monthPayroll);
        projectionData.taxes.push(monthTaxes);
        projectionData.eventAmounts.push(eventTotal);
    }

    updateDisplay();
    generateAIInsights();
}

function updateDisplay() {
    if (!projectionData) return;

    const rate = exchangeRates[currentCurrency];
    const symbol = CURRENCY_SYMBOLS[currentCurrency];

    // Update chart
    chart.data.labels = projectionData.months;
    chart.data.datasets[0].data = projectionData.balances.map(b => b / rate);
    
    // Color based on balance
    const colors = projectionData.balances.map(b => b >= 0 ? '#34d399' : '#f43f5e');
    chart.data.datasets[0].pointBackgroundColor = colors;
    chart.data.datasets[0].borderColor = colors[colors.length - 1];
    chart.update();

    // Update metrics
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const avgExpenses = (projectionData.operatingExpenses[0] + projectionData.payrolls[0] + projectionData.taxes[0]);
    const runway = initialBalance > 0 && avgExpenses > 0 ? Math.floor(initialBalance / avgExpenses) : Infinity;

    document.getElementById('currentBalance').textContent = `${symbol} ${(initialBalance / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}`;
    document.getElementById('burnRate').textContent = `${symbol} ${(avgExpenses / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}`;
    document.getElementById('runway').textContent = runway === Infinity ? '∞' : `${runway} meses`;

    // Color code runway
    const runwayCard = document.getElementById('runwayCard');
    const runwayElement = document.getElementById('runway');
    
    if (runway < 3 && runway !== Infinity) {
        runwayCard.classList.add('danger-glow');
        runwayElement.classList.remove('text-white', 'text-emerald-400');
        runwayElement.classList.add('text-rose-400');
    } else if (runway >= 6 || runway === Infinity) {
        runwayCard.classList.remove('danger-glow');
        runwayElement.classList.remove('text-white', 'text-rose-400');
        runwayElement.classList.add('text-emerald-400');
    } else {
        runwayCard.classList.remove('danger-glow');
        runwayElement.classList.remove('text-rose-400', 'text-emerald-400');
        runwayElement.classList.add('text-white');
    }

    // Update breakdown table
    updateBreakdownTable(symbol, rate);
}

function updateBreakdownTable(symbol, rate) {
    const tbody = document.getElementById('breakdownBody');
    tbody.innerHTML = '';
    
    for (let i = 0; i < 12; i++) {
        const row = document.createElement('tr');
        row.className = 'border-b border-slate-700/50 hover:bg-slate-800/30 transition-colors';
        const balance = projectionData.balances[i];
        const balanceClass = balance >= 0 ? 'text-emerald-400' : 'text-rose-400';
        
        row.innerHTML = `
            <td class="py-3 px-4 font-semibold">${projectionData.months[i]}</td>
            <td class="text-right py-3 px-4 text-emerald-400">${symbol} ${(projectionData.incomes[i] / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
            <td class="text-right py-3 px-4 text-rose-300">${symbol} ${(projectionData.operatingExpenses[i] / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
            <td class="text-right py-3 px-4 text-rose-300">${symbol} ${(projectionData.payrolls[i] / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
            <td class="text-right py-3 px-4 text-orange-300">${symbol} ${(projectionData.taxes[i] / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
            <td class="text-right py-3 px-4 text-yellow-300">${symbol} ${(projectionData.eventAmounts[i] / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
            <td class="text-right py-3 px-4 font-bold ${balanceClass}">${symbol} ${(balance / rate).toLocaleString('es-PE', {minimumFractionDigits: 2})}</td>
        `;
        tbody.appendChild(row);
    }
}

function generateAIInsights() {
    const insightsContainer = document.getElementById('aiInsights');
    insightsContainer.innerHTML = '';
    
    const insights = [];
    const initialBalance = parseFloat(document.getElementById('initialBalance').value) || 0;
    const avgExpenses = (projectionData.operatingExpenses[0] + projectionData.payrolls[0] + projectionData.taxes[0]);
    const runway = initialBalance > 0 && avgExpenses > 0 ? Math.floor(initialBalance / avgExpenses) : Infinity;
    
    // Check for negative balances
    const firstNegativeMonth = projectionData.balances.findIndex(b => b < 0);
    if (firstNegativeMonth !== -1) {
        insights.push({
            type: 'critical',
            message: AI_INSIGHTS.critical[0].replace('{month}', firstNegativeMonth + 1)
        });
    }
    
    // Check runway
    if (runway < 3 && runway !== Infinity) {
        insights.push({
            type: 'critical',
            message: AI_INSIGHTS.critical[1]
        });
    } else if (runway >= 6 || runway === Infinity) {
        insights.push({
            type: 'success',
            message: AI_INSIGHTS.success[1]
        });
    } else {
        insights.push({
            type: 'warning',
            message: AI_INSIGHTS.warning[0]
        });
    }
    
    // Check income vs expenses trend
    const avgIncome = projectionData.incomes.reduce((a, b) => a + b, 0) / projectionData.incomes.length;
    const totalExpenses = projectionData.operatingExpenses[0] + projectionData.payrolls[0] + projectionData.taxes[0];
    
    if (totalExpenses > avgIncome) {
        insights.push({
            type: 'critical',
            message: AI_INSIGHTS.critical[2]
        });
    } else if (avgIncome > totalExpenses * 1.3) {
        insights.push({
            type: 'success',
            message: AI_INSIGHTS.success[0]
        });
    }
    
    // Add random recommendation
    const randomRec = AI_INSIGHTS.recommendations[Math.floor(Math.random() * AI_INSIGHTS.recommendations.length)];
    insights.push({
        type: 'info',
        message: '💡 ' + randomRec
    });
    
    // Display insights
    insights.forEach(insight => {
        const div = document.createElement('div');
        div.className = `insight-card insight-${insight.type}`;
        div.textContent = insight.message;
        insightsContainer.appendChild(div);
    });
}

// Event Management
function addEvent() {
    const month = parseInt(document.getElementById('eventMonth').value);
    const description = document.getElementById('eventDescription').value.trim();
    const amount = parseFloat(document.getElementById('eventAmount').value);
    
    if (!description || !amount) {
        alert('Por favor completa todos los campos del evento');
        return;
    }
    
    const event = { month, description, amount, id: Date.now() };
    events.push(event);
    
    // Clear inputs
    document.getElementById('eventDescription').value = '';
    document.getElementById('eventAmount').value = '';
    
    renderEvents();
    if (projectionData) calculateProjection();
}

function renderEvents() {
    const container = document.getElementById('eventsList');
    container.innerHTML = '';
    
    events.forEach(event => {
        const div = document.createElement('div');
        div.className = 'event-item flex justify-between items-center';
        div.innerHTML = `
            <div>
                <span class="text-emerald-400 font-semibold">Mes ${event.month}</span>
                <span class="text-gray-400 mx-2">|</span>
                <span class="text-white">${event.description}</span>
                <span class="text-gray-400 mx-2">|</span>
                <span class="text-rose-400 font-semibold">S/ ${event.amount.toLocaleString('es-PE')}</span>
            </div>
            <button onclick="removeEvent(${event.id})" class="text-rose-400 hover:text-rose-300 font-bold">✕</button>
        `;
        container.appendChild(div);
    });
}

function removeEvent(id) {
    events = events.filter(e => e.id !== id);
    renderEvents();
    if (projectionData) calculateProjection();
}

// Scenario Management
function applyPandemic() {
    scenarioActive = 'pandemic';
    alert('🦠 Escenario Pandemia activado: Ventas al 0% por 3 meses');
    if (projectionData) calculateProjection();
}

function applyHyperGrowth() {
    scenarioActive = 'hypergrowth';
    alert('🚀 Escenario Hiper-Crecimiento activado: 2x ventas, +30% costos fijos');
    if (projectionData) calculateProjection();
}

function applyCrisisCobranza() {
    scenarioActive = 'cobranza';
    alert('⏰ Escenario Crisis de Cobranza activado: Ingresos retrasados 60 días');
    if (projectionData) calculateProjection();
}

function resetScenario() {
    scenarioActive = null;
    alert('🔄 Escenario reseteado a condiciones normales');
    if (projectionData) calculateProjection();
}

// Import Functions
function importFromSueldoPro() {
    const confirm = window.confirm('¿Importar datos desde SueldoPro?\n\nNómina: S/ ' + SUELDOPRO_DATA.monthlyTotal.toLocaleString('es-PE'));
    if (confirm) {
        document.getElementById('payroll').value = SUELDOPRO_DATA.monthlyTotal;
        alert('✅ Datos importados exitosamente desde SueldoPro');
    }
}

function importFromMarginMaster() {
    const confirm = window.confirm('¿Importar datos desde MarginMaster?\n\nIngresos Totales: S/ ' + MARGINMASTER_DATA.totalRevenue.toLocaleString('es-PE'));
    if (confirm) {
        document.getElementById('monthlyIncome').value = MARGINMASTER_DATA.totalRevenue;
        document.getElementById('operatingExpenses').value = MARGINMASTER_DATA.totalCost;
        alert('✅ Datos importados exitosamente desde MarginMaster');
    }
}

// Storage Functions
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
        scenarioActive: scenarioActive
    };
    
    const scenarios = JSON.parse(localStorage.getItem('liquidezforce_scenarios') || '[]');
    scenarios.push(scenario);
    localStorage.setItem('liquidezforce_scenarios', JSON.stringify(scenarios));
    
    alert('💾 Escenario guardado exitosamente: ' + scenarioName);
}

function loadScenario() {
    const scenarios = JSON.parse(localStorage.getItem('liquidezforce_scenarios') || '[]');
    
    if (scenarios.length === 0) {
        alert('No hay escenarios guardados');
        return;
    }
    
    const list = scenarios.map((s, i) => `${i + 1}. ${s.name} (${new Date(s.date).toLocaleDateString('es-PE')})`).join('\n');
    const selection = prompt('Selecciona un escenario:\n\n' + list + '\n\nIngresa el número:');
    
    if (!selection) return;
    
    const index = parseInt(selection) - 1;
    if (index < 0 || index >= scenarios.length) {
        alert('Selección inválida');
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
    
    alert('📂 Escenario cargado exitosamente: ' + scenario.name);
}

function exportImage() {
    const canvas = document.getElementById('cashflowChart');
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'liquidezforce_proyeccion_' + new Date().getTime() + '.png';
    link.href = url;
    link.click();
    
    alert('🖼️ Imagen exportada exitosamente');
}