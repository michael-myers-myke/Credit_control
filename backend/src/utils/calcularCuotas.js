
const { ErrorNegocio } = require('./errores');

const {
    aCentavos,
    aTexto,
    validarMontoPositivo
} = require('./dinero');

const { esFechaValida } = require('./fechas');


// Configuración de periodicidades
const DIAS_POR_PERIODO = {
    semanal: 7,
    quincenal: 15
};

const PERIODICIDADES_VALIDAS = [
    'semanal',
    'quincenal'
];


// Límite de NUMERIC(12,2)
const MAXIMO_CENTAVOS = 999999999999n;


// Validar tasa de interés
const validarTasaInteres = (tasa) => {

    if (
        !['number', 'string'].includes(typeof tasa) ||
        !/^\d{1,3}(\.\d{1,2})?$/.test(String(tasa))
    ) {
        throw new ErrorNegocio(
            'La tasa de interés debe tener máximo dos decimales',
            400
        );
    }

    const tasaCentavos = aCentavos(tasa);

    if (
        tasaCentavos < 0n ||
        tasaCentavos > 10000n
    ) {
        throw new ErrorNegocio(
            'La tasa de interés debe estar entre 0 y 100',
            400
        );
    }

    return tasaCentavos;

};


// Sumar períodos a una fecha
const sumarPeriodos = (
    fechaTexto,
    periodicidad,
    numeroPeriodo
) => {

    const [anio, mes, dia] =
        fechaTexto.split('-').map(Number);

    const dias =
        DIAS_POR_PERIODO[periodicidad];

    const fecha = new Date(
        Date.UTC(
            anio,
            mes - 1,
            dia + dias * numeroPeriodo
        )
    );

    const fechaResultado =
        fecha.toISOString().slice(0, 10);

    if (!esFechaValida(fechaResultado)) {
        throw new ErrorNegocio(
            'La fecha de vencimiento está fuera del rango permitido',
            400
        );
    }

    return fechaResultado;

};


// Calcular cuotas con precisión monetaria
const calcularCuotas = ({
    monto,
    tasaInteres,
    numCuotas,
    periodicidad,
    fechaDesembolso
}) => {

    // Validar capital
    const montoCentavos =
        validarMontoPositivo(monto);

    // Validar tasa con máximo dos decimales
    const tasaCentavos =
        validarTasaInteres(tasaInteres);

    // Validar cantidad de cuotas
    if (
        !Number.isInteger(numCuotas) ||
        numCuotas < 1 ||
        numCuotas > 365
    ) {
        throw new ErrorNegocio(
            'El número de cuotas debe estar entre 1 y 365',
            400
        );
    }

    // Validar periodicidad
    if (
        !PERIODICIDADES_VALIDAS.includes(
            periodicidad
        )
    ) {
        throw new ErrorNegocio(
            'La periodicidad no es válida',
            400
        );
    }

    // Validar fecha
    if (!esFechaValida(fechaDesembolso)) {
        throw new ErrorNegocio(
            'La fecha de desembolso no es válida',
            400
        );
    }

    // Calcular intereses utilizando BigInt
    // Redondeo al centavo más cercano
    const interesCentavos =
        (
            montoCentavos * tasaCentavos
            + 5000n
        ) / 10000n;

    // Total del crédito
    const totalCentavos =
        montoCentavos + interesCentavos;

    // Convertir cantidad de cuotas a BigInt
    const cantidadCuotas = BigInt(numCuotas);

    // Calcular valor base y sobrante
    const baseCuota =
        totalCentavos / cantidadCuotas;

    const resto =
        totalCentavos % cantidadCuotas;

    // Evitar cuotas con valor cero
    if (baseCuota <= 0n) {
        throw new ErrorNegocio(
            'El monto es insuficiente para la cantidad de cuotas solicitadas',
            400
        );
    }

    // Validar que la cuota mayor pueda
    // almacenarse en PostgreSQL
    const ultimaCuota = baseCuota + resto;

    if (ultimaCuota > MAXIMO_CENTAVOS) {
        throw new ErrorNegocio(
            'El valor de la cuota supera el rango monetario permitido',
            400
        );
    }

    const cuotas = [];

    // Generar plan de pagos
    for (
        let index = 1;
        index <= numCuotas;
        index++
    ) {

        const esUltima =
            index === numCuotas;

        const valorCentavos = esUltima
            ? baseCuota + resto
            : baseCuota;

        cuotas.push({

            numero: index,

            fechaVencimiento: sumarPeriodos(
                fechaDesembolso,
                periodicidad,
                index
            ),

            valor: aTexto(valorCentavos)

        });

    }

    return cuotas;

};


module.exports = {
    calcularCuotas,
    validarTasaInteres,
    PERIODICIDADES_VALIDAS
};
