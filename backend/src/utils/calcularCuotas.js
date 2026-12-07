

const DIAS_POR_PERIODO = {semanal: 7, quincenal: 15};
const PERIODICIDADES_VALIDAS = ['semanal', 'quincenal'];


const centavosATexto = (centavos) => 
    `${Math.floor(centavos / 100)}.${String(centavos % 100).padStart(2, '0')}`;


// Suma n periodos a una fecha 'YYYY-MM-DD' y devuelve otra 'YYYY-MM-DD'
const sumarPeriodos = (fechaTexto, periodicidad, n) => {
    const [anio, mes, dia] = fechaTexto.split('-').map(Number);

    if (periodicidad === 'mensual') {
        // Primero se ubica el mes destino (día 1), luego se ajusta el día
        const base = new Date(Date.UTC(anio, mes - 1 + n, 1));
        const ultimoDiaDelMes = new Date(
            Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)
        ).getUTCDate();
        base.setUTCDate(Math.min(dia, ultimoDiaDelMes)); // 31 de enero + 1 mes → 28 de febrero
        return base.toISOString().slice(0, 10);
    }

    const fecha = new Date(Date.UTC(anio, mes - 1, dia + DIAS_POR_PERIODO[periodicidad] * n));
    return fecha.toISOString().slice(0, 10);
};


const calcularCuotas = ({monto, tasaInteres, numCuotas, periodicidad, fechaDesembolso}) => {

    const montoCentavos = Math.round(Number(monto) * 100);


    const totalCentavos = Math.round(montoCentavos * (1 + Number(tasaInteres) / 100));


    const baseCuota = Math.floor(totalCentavos / numCuotas);
    const resto = totalCentavos - baseCuota * numCuotas;


    const cuotas = [];

    for (let index = 1; index <= numCuotas; index++) {
        const esUltima = index === numCuotas;
        const valorCentavos = esUltima ? baseCuota + resto : baseCuota;

        cuotas.push({
            numero: index,
            fechaVencimiento: sumarPeriodos(fechaDesembolso, periodicidad, index),
            valor: centavosATexto(valorCentavos),
        });
        
    }
    return cuotas;

};


module.exports = {
    calcularCuotas,
    PERIODICIDADES_VALIDAS
};