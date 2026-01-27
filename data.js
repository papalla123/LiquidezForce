// ============================================
// LIQUIDEZ FORCE - DATA ENGINE 2026
// Motor de Predicción Financiera para Perú
// ============================================

// Configuración de tasas de cambio (actualizadas para 2026)
const DEFAULT_EXCHANGE_RATES = {
    PEN: 1,
    USD: 3.72,      // Proyección 2026
    MXN: 0.21,
    COP: 0.00093,
    CLP: 0.0041,
    EUR: 4.05,
    BRL: 0.74
};

const CURRENCY_SYMBOLS = {
    PEN: 'S/',
    USD: '$',
    MXN: 'MX$',
    COP: 'COL$',
    CLP: 'CLP$',
    EUR: '€',
    BRL: 'R$'
};

// Meses del año
const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// Coeficientes de gasto estacional para Perú 2026
// Basado en patrones históricos de consumo
const SEASONAL_EXPENSE_MULTIPLIERS = {
    1: 1.15,  // Enero: Post-fiestas, colegios
    2: 1.05,  // Febrero: Verano
    3: 1.30,  // Marzo: PICO - Útiles escolares, matrículas
    4: 0.95,  // Abril: Normalización
    5: 1.05,  // Mayo: Día de la madre
    6: 1.10,  // Junio: Día del padre, mitad de año
    7: 1.15,  // Julio: Fiestas Patrias
    8: 0.90,  // Agosto: Mes tranquilo
    9: 0.95,  // Septiembre: Primavera
    10: 1.05, // Octubre: Pre-campaña navideña
    11: 1.10, // Noviembre: Black Friday, Cyber
    12: 1.35  // Diciembre: PICO - Navidad, regalos, fiestas
};

// Inflación proyectada mensual para Perú 2026
// Basado en proyecciones del BCR
const INFLATION_RATE_2026 = {
    monthly: 0.0025,  // 0.25% mensual
    annual: 0.03      // 3% anual proyectado
};

// Datos de ejemplo para importación desde SueldoPro
const SUELDOPRO_DATA = {
    employees: [
        { name: 'Juan Pérez', salary: 3500, benefits: 600, taxes: 420 },
        { name: 'María García', salary: 2800, benefits: 450, taxes: 336 },
        { name: 'Carlos López', salary: 2200, benefits: 350, taxes: 264 }
    ],
    monthlyTotal: 8500,
    totalBenefits: 1400,
    totalTaxes: 1020,
    netPayroll: 8880
};

// Datos de ejemplo para importación desde MarginAxis
const MARGINMASTER_DATA = {
    products: [
        { name: 'Producto A', revenue: 18000, cost: 8500, margin: 9500, marginPercent: 52.8 },
        { name: 'Producto B', revenue: 12000, cost: 5200, margin: 6800, marginPercent: 56.7 },
        { name: 'Producto C', revenue: 6500, cost: 2300, margin: 4200, marginPercent: 64.6 }
    ],
    totalRevenue: 36500,
    totalCost: 16000,
    totalMargin: 20500,
    avgMarginPercent: 56.2
};

// Sistema de Insights de IA
const AI_INSIGHTS = {
    critical: [
        {
            condition: 'negativeBalance',
            icon: '🚨',
            title: 'Alerta Crítica de Liquidez',
            message: 'Tu saldo se vuelve negativo en el mes {month}. Acción inmediata requerida.',
            actions: ['Reducir gastos urgentemente', 'Buscar línea de crédito', 'Acelerar cobranzas']
        },
        {
            condition: 'shortRunway',
            icon: '⚠️',
            title: 'Runway Crítico',
            message: 'Tu runway es menor a 3 meses ({runway} meses). Riesgo de insolvencia.',
            actions: ['Congelar contrataciones', 'Revisar gastos fijos', 'Buscar inversión']
        },
        {
            condition: 'expensesExceedIncome',
            icon: '🔴',
            title: 'Quemando Efectivo',
            message: 'Tus gastos superan consistentemente a tus ingresos. Modelo insostenible.',
            actions: ['Aumentar precios', 'Reducir costos operativos', 'Pivotar modelo de negocio']
        }
    ],
    warning: [
        {
            condition: 'tightMargin',
            icon: '⚡',
            title: 'Margen Ajustado',
            message: 'Tu colchón financiero es limitado. Vulnerabilidad ante imprevistos.',
            actions: ['Crear fondo de emergencia', 'Diversificar ingresos', 'Optimizar gastos']
        },
        {
            condition: 'growingExpenses',
            icon: '📈',
            title: 'Gastos en Crecimiento',
            message: 'Tus gastos crecen más rápido que tus ingresos. Monitorear de cerca.',
            actions: ['Auditar costos variables', 'Negociar con proveedores', 'Automatizar procesos']
        },
        {
            condition: 'seasonalRisk',
            icon: '📅',
            title: 'Riesgo Estacional',
            message: 'Se aproxima un mes de alto gasto ({month}). Preparar liquidez adicional.',
            actions: ['Acumular reservas', 'Ajustar proyecciones', 'Planificar gastos']
        }
    ],
    success: [
        {
            condition: 'healthyCashflow',
            icon: '✅',
            title: 'Flujo Saludable',
            message: 'Tu flujo de caja es sólido. Momento ideal para crecer estratégicamente.',
            actions: ['Invertir en marketing', 'Expandir equipo', 'Innovar productos']
        },
        {
            condition: 'strongRunway',
            icon: '🎯',
            title: 'Posición Sólida',
            message: 'Tu runway supera los 6 meses. Excelente estabilidad financiera.',
            actions: ['Considerar expansión', 'Optimizar inversiones', 'Aumentar márgenes']
        },
        {
            condition: 'positiveGrowth',
            icon: '🚀',
            title: 'Crecimiento Sostenible',
            message: 'Tus ingresos crecen más rápido que tus costos. Mantén el rumbo.',
            actions: ['Escalar operaciones', 'Reinvertir utilidades', 'Construir marca']
        }
    ],
    recommendations: [
        '💡 Negocia términos de pago a 60 días con proveedores principales para mejorar flujo.',
        '💡 Implementa cobranza anticipada con descuento del 2% para acelerar ingresos.',
        '💡 Revisa suscripciones y servicios: el promedio de ahorro es 15-20% del gasto.',
        '💡 Considera línea de crédito preventiva: mejor tenerla y no usarla que necesitarla.',
        '💡 Automatiza procesos repetitivos: puede reducir costos operativos hasta 30%.',
        '💡 Diversifica fuentes de ingreso: reduce riesgo de concentración en un solo cliente.',
        '💡 Implementa presupuesto base cero: justifica cada gasto mensualmente.',
        '💡 Negocia descuentos por pago adelantado anual en servicios recurrentes.',
        '💡 Audita gastos hormiga: pequeños gastos pueden sumar 10-15% del presupuesto.',
        '💡 Establece fondo de emergencia equivalente a 3-6 meses de operación.'
    ]
};

// Escenarios predefinidos "What-If"
const SCENARIOS = {
    pandemic: {
        name: 'Pandemia / Crisis Sanitaria',
        description: 'Ventas caen a 0% por 3 meses consecutivos',
        icon: '🦠',
        duration: 3,
        incomeMultiplier: 0,
        expenseMultiplier: 1,
        notes: 'Simula una crisis sanitaria que paraliza ventas pero mantiene costos fijos'
    },
    hypergrowth: {
        name: 'Hiper-Crecimiento',
        description: 'Ventas duplican, costos aumentan 30%',
        icon: '🚀',
        duration: 12,
        incomeMultiplier: 2,
        expenseMultiplier: 1.3,
        notes: 'Simula ronda de inversión o crecimiento viral con aumento de estructura'
    },
    cobranza: {
        name: 'Crisis de Cobranza',
        description: 'Clientes retrasan pagos 60 días',
        icon: '⏰',
        duration: 12,
        delayMonths: 2,
        notes: 'Simula problemas de liquidez por cobros retrasados'
    },
    recession: {
        name: 'Recesión Económica',
        description: 'Ventas bajan 40%, clientes negocian descuentos',
        icon: '📉',
        duration: 6,
        incomeMultiplier: 0.6,
        expenseMultiplier: 0.95,
        notes: 'Simula recesión económica con caída de ventas pero costos rígidos'
    },
    expansion: {
        name: 'Expansión Regional',
        description: 'Nuevas sucursales: +50% costos, +80% ingresos',
        icon: '🌎',
        duration: 12,
        incomeMultiplier: 1.8,
        expenseMultiplier: 1.5,
        delayMonths: 3,
        notes: 'Simula apertura de nuevas sucursales con inversión inicial'
    },
    costOptimization: {
        name: 'Optimización de Costos',
        description: 'Reducción agresiva: -25% gastos operativos',
        icon: '✂️',
        duration: 12,
        incomeMultiplier: 1,
        expenseMultiplier: 0.75,
        notes: 'Simula programa de reducción de costos y eficiencia operativa'
    }
};

// Categorías de gastos para análisis detallado
const EXPENSE_CATEGORIES = {
    fixed: {
        name: 'Gastos Fijos',
        items: ['Alquiler', 'Servicios', 'Seguros', 'Planilla base', 'Software/SaaS'],
        color: '#ef4444',
        priority: 'high'
    },
    variable: {
        name: 'Gastos Variables',
        items: ['Materia prima', 'Comisiones', 'Marketing', 'Logística'],
        color: '#f59e0b',
        priority: 'medium'
    },
    discretionary: {
        name: 'Gastos Discrecionales',
        items: ['Capacitaciones', 'Eventos', 'Viajes', 'Beneficios extra'],
        color: '#3b82f6',
        priority: 'low'
    },
    hormiga: {
        name: 'Gastos Hormiga',
        items: ['Delivery', 'Streaming', 'Propinas', 'Snacks', 'Taxis'],
        color: '#8b5cf6',
        priority: 'optimization',
        savingPotential: '15-25%'
    }
};

// Benchmarks de salud financiera para scoring
const HEALTH_BENCHMARKS = {
    excellent: {
        minScore: 80,
        runway: 12,
        cashflowRatio: 1.5,
        description: 'Excelente posición financiera',
        color: '#10b981',
        icon: '🌟'
    },
    good: {
        minScore: 60,
        runway: 6,
        cashflowRatio: 1.2,
        description: 'Buena salud financiera',
        color: '#3b82f6',
        icon: '👍'
    },
    fair: {
        minScore: 40,
        runway: 3,
        cashflowRatio: 1.0,
        description: 'Salud financiera aceptable',
        color: '#f59e0b',
        icon: '⚠️'
    },
    poor: {
        minScore: 20,
        runway: 1,
        cashflowRatio: 0.8,
        description: 'Salud financiera débil',
        color: '#ef4444',
        icon: '🚨'
    },
    critical: {
        minScore: 0,
        runway: 0,
        cashflowRatio: 0,
        description: 'Situación crítica',
        color: '#dc2626',
        icon: '☠️'
    }
};

// Fórmulas de cálculo avanzadas
const FORMULAS = {
    // Burn Rate = (Gastos Totales) / Días del Mes
    burnRate: (expenses, daysInMonth = 30) => {
        return expenses / daysInMonth;
    },
    
    // Runway = Liquidez Actual / Burn Rate Mensual
    runway: (currentBalance, monthlyBurn) => {
        if (monthlyBurn <= 0) return Infinity;
        return currentBalance / monthlyBurn;
    },
    
    // Score de Salud = ((Liquidez / Gastos Mensuales) * 10 + Ratio Ingreso/Gasto * 30 + Tendencia * 10)
    healthScore: (balance, monthlyExpenses, income, projectionTrend) => {
        if (monthlyExpenses <= 0) return 100;
        
        // Componente 1: Runway (40 puntos máximo)
        const runwayScore = Math.min(40, (balance / monthlyExpenses) * 6.67);
        
        // Componente 2: Ratio Ingreso/Gasto (40 puntos máximo)
        const ratioScore = monthlyExpenses > 0 ? 
            Math.min(40, (income / monthlyExpenses - 1) * 40) : 0;
        
        // Componente 3: Tendencia de proyección (20 puntos máximo)
        const trendScore = projectionTrend >= 0 ? 20 : Math.max(0, 20 + projectionTrend * 2);
        
        return Math.min(100, Math.max(0, runwayScore + ratioScore + trendScore));
    },
    
    // Quick Ratio = Activos Líquidos / Pasivos Corrientes
    quickRatio: (liquidAssets, currentLiabilities) => {
        if (currentLiabilities <= 0) return Infinity;
        return liquidAssets / currentLiabilities;
    },
    
    // Días de Caja = (Caja Disponible / Gastos Diarios)
    cashDays: (availableCash, dailyExpenses) => {
        if (dailyExpenses <= 0) return Infinity;
        return Math.floor(availableCash / dailyExpenses);
    },
    
    // Eficiencia Operativa = Margen Operativo / Ingresos
    operationalEfficiency: (operatingMargin, revenue) => {
        if (revenue <= 0) return 0;
        return (operatingMargin / revenue) * 100;
    }
};

// Consejos contextuales basados en el score
const CONTEXTUAL_ADVICE = {
    0: 'EMERGENCIA: Busca financiamiento de emergencia inmediatamente. Considera reestructuración total.',
    10: 'CRÍTICO: Suspende gastos no esenciales. Renegocia deudas. Acelera cobranzas urgentemente.',
    20: 'RIESGO ALTO: Implementa plan de contingencia. Reduce costos variables. Busca inyección de capital.',
    30: 'PRECAUCIÓN: Ajusta presupuesto. Optimiza gastos. Fortalece reservas de efectivo.',
    40: 'ATENCIÓN: Monitorea flujo semanalmente. Identifica gastos hormiga. Mejora márgenes.',
    50: 'ESTABLE: Mantén disciplina financiera. Construye fondo de emergencia de 3 meses.',
    60: 'SALUDABLE: Considera inversiones estratégicas. Expande capacidades. Diversifica ingresos.',
    70: 'MUY BIEN: Optimiza estructura de capital. Evalúa oportunidades de crecimiento.',
    80: 'EXCELENTE: Maximiza ROI. Considera expansión. Refuerza ventajas competitivas.',
    90: 'SOBRESALIENTE: Posición ideal para escalar. Invierte en innovación. Domina el mercado.'
};

// Eventos económicos de Perú 2026 (proyectados)
const ECONOMIC_EVENTS_2026 = [
    { month: 2, event: 'Reajuste de sueldos mínimos (proyectado)', impact: 'moderate' },
    { month: 3, event: 'Temporada escolar - Pico de gastos familiares', impact: 'high' },
    { month: 5, event: 'Declaración anual de impuestos', impact: 'high' },
    { month: 7, event: 'Fiestas Patrias - Aumento de consumo', impact: 'moderate' },
    { month: 11, event: 'Black Friday y Cyber Monday', impact: 'high' },
    { month: 12, event: 'Campaña navideña - Pico de ventas y gastos', impact: 'high' }
];

// Export para uso en script.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        DEFAULT_EXCHANGE_RATES,
        CURRENCY_SYMBOLS,
        MONTHS,
        SEASONAL_EXPENSE_MULTIPLIERS,
        INFLATION_RATE_2026,
        SUELDOPRO_DATA,
        MARGINMASTER_DATA,
        AI_INSIGHTS,
        SCENARIOS,
        EXPENSE_CATEGORIES,
        HEALTH_BENCHMARKS,
        FORMULAS,
        CONTEXTUAL_ADVICE,
        ECONOMIC_EVENTS_2026
    };
}
