// Datos de ejemplo para importación simulada
const SUELDOPRO_DATA = {
    employees: [
        { name: 'Juan Pérez', salary: 3000, benefits: 500 },
        { name: 'María García', salary: 2500, benefits: 400 },
        { name: 'Carlos López', salary: 2000, benefits: 300 }
    ],
    monthlyTotal: 8000,
    taxes: 1200,
    benefits: 1200
};

const MARGINMASTER_DATA = {
    products: [
        { name: 'Producto A', revenue: 15000, cost: 8000, margin: 7000 },
        { name: 'Producto B', revenue: 10000, cost: 5000, margin: 5000 },
        { name: 'Producto C', revenue: 5000, cost: 2000, margin: 3000 }
    ],
    totalRevenue: 30000,
    totalCost: 15000,
    totalMargin: 15000
};

// Mensajes de la IA Advisor
const AI_INSIGHTS = {
    critical: [
        'Alerta Crítica: Tu saldo se vuelve negativo en el mes {month}. Considera reducir gastos o buscar financiamiento.',
        'Peligro: Tu runway es menor a 3 meses. Necesitas acción inmediata para asegurar la supervivencia.',
        'Zona Roja: Los gastos superan los ingresos consistentemente. Revisa tu modelo de negocio.'
    ],
    warning: [
        'Advertencia: El margen de maniobra es ajustado. Mantén un colchón de emergencia.',
        'Atención: Los gastos están creciendo más rápido que los ingresos.',
        'Cuidado: Un evento imprevisto podría comprometer tu liquidez en los próximos meses.'
    ],
    success: [
        'Excelente: Tu flujo de caja es saludable. Considera invertir el excedente.',
        'Muy bien: Tu runway supera los 6 meses. Estás en una posición sólida.',
        'Positivo: El crecimiento de ingresos está superando el aumento de costos.'
    ],
    recommendations: [
        'Considera negociar mejores términos de pago con proveedores.',
        'Explora opciones de financiamiento preventivo mientras estás en buena posición.',
        'Revisa tus costos fijos mensuales para identificar oportunidades de ahorro.',
        'Analiza implementar un sistema de cobros más agresivo para mejorar el flujo.',
        'Evalúa diversificar tus fuentes de ingreso para reducir riesgo.'
    ]
};

// Escenarios predefinidos
const SCENARIOS = {
    pandemic: {
        name: 'Pandemia',
        description: 'Ventas al 0% por 3 meses',
        icon: '🦠'
    },
    hypergrowth: {
        name: 'Hiper-Crecimiento',
        description: '2x ventas, +30% costos',
        icon: '🚀'
    },
    cobranza: {
        name: 'Crisis de Cobranza',
        description: '60 días de retraso',
        icon: '⏰'
    }
};

// Configuración de tasas de cambio por defecto
const DEFAULT_EXCHANGE_RATES = {
    PEN: 1,
    USD: 3.75,
    MXN: 0.22,
    COP: 0.00095,
    CLP: 0.0042
};

const CURRENCY_SYMBOLS = {
    PEN: 'S/',
    USD: '$',
    MXN: '$',
    COP: '$',
    CLP: '$'
};

// Meses del año
const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];