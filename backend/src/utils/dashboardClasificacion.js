const {
    aCentavos,
    aTexto
} = require('./dinero');


function clasificarRutas(rutas) {

    const destacados = {
        mayorGanancia: null,
        mejorRendimiento: null,
        mayorCrecimiento: null,
        mayorReduccionGastos: null,
        mejorRecuperacion: null
    };


    /**
     * Registra el mayor valor positivo
     * y conserva todas las rutas empatadas.
     */
    function destacar(clave, valor, id) {

        if (valor <= 0n) {
            return;
        }

        const previo = destacados[clave];

        if (
            !previo ||
            valor > aCentavos(previo.valor)
        ) {

            destacados[clave] = {
                valor: aTexto(valor),
                rutaIds: [id]
            };

        } else if (
            valor === aCentavos(previo.valor)
        ) {

            previo.rutaIds.push(id);
        }
    }


    const activas = [];
    const sinActividad = [];


    for (const {
        rutaId,
        actual,
        variacion
    } of rutas) {

        const resultado = aCentavos(
            actual.resultadoOperativo
        );


        // Identificar actividad financiera.

        const activa = [
            'recaudado',
            'gastos',
            'desembolsado',
            'capitalDevuelto'
        ].some(
            campo => aCentavos(actual[campo]) !== 0n
        );

        if (!activa) {

            sinActividad.push(rutaId);

            continue;
        }


        activas.push({
            rutaId,
            resultado
        });


        // Mayor ganancia.

        destacar(
            'mayorGanancia',
            resultado,
            rutaId
        );


        // Mejor rendimiento porcentual.

        if (actual.rendimientoPorcentaje != null) {

            destacar(
                'mejorRendimiento',
                aCentavos(actual.rendimientoPorcentaje),
                rutaId
            );
        }


        // Validar la disponibilidad de comparación.

        if (
            !variacion ||
            variacion.distintaDuracion
        ) {
            continue;
        }


        const {
            gastos,
            resultadoOperativo
        } = variacion.indicadores;


        // Mayor reducción de gastos.

        if (gastos.diferencia != null) {

            destacar(
                'mayorReduccionGastos',
                -aCentavos(gastos.diferencia),
                rutaId
            );
        }


        // El crecimiento destacado requiere
        // un resultado operativo positivo.

        if (
            resultado <= 0n ||
            resultadoOperativo.diferencia == null
        ) {
            continue;
        }


        const mejora = aCentavos(
            resultadoOperativo.diferencia
        );


        destacar(
            'mayorCrecimiento',
            mejora,
            rutaId
        );


        // Recuperación de pérdidas.

        if (
            resultadoOperativo.estado ===
            'paso_a_ganancia'
        ) {

            destacar(
                'mejorRecuperacion',
                mejora,
                rutaId
            );
        }
    }


    // Ordenar los identificadores empatados.

    for (const d of Object.values(destacados)) {

        if (d) {
            d.rutaIds.sort((a, b) => a - b);
        }
    }


    // Ordenar por resultado operativo.

    activas.sort((a, b) =>
        a.resultado === b.resultado
            ? a.rutaId - b.rutaId
            : a.resultado > b.resultado
                ? -1
                : 1
    );


    // Asignar posiciones respetando empates.

    let puesto = 0;

    const clasificacion = activas.map(
        ({ rutaId, resultado }, i) => {

            if (
                i === 0 ||
                resultado !== activas[i - 1].resultado
            ) {
                puesto = i + 1;
            }

            return {
                rutaId,
                puesto
            };
        }
    );


    // Identificar rutas con pérdidas.

    const requierenAtencion = activas
        .filter(r => r.resultado < 0n)
        .map(r => r.rutaId);


    return {
        clasificacion,
        destacados,
        requierenAtencion,
        sinActividad
    };
}


module.exports = {
    clasificarRutas
};