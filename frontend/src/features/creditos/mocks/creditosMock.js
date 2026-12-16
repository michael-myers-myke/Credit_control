
// Datos exclusivamente ficticios para pruebas de interfaz

export const creditosMock = [

    {
        id: 101,
        cliente_id: 25,
        cliente: 'Cliente QA 01',
        documento: '990000001',
        ruta_id: 3,
        ruta: 'Ruta Norte',
        ruta_activa: true,
        ciudad_id: 1,
        ciudad: 'Pereira',
        monto: '100000.00',
        tasa_interes: '10.00',
        num_cuotas: 2,
        periodicidad: 'semanal',
        fecha_desembolso: '2026-12-01',
        estado: 'activo',
        estado_consulta: 'activo',
        cancelado_por: null,
        cancelado_en: null,
        motivo_cancelacion: null,
        tipo_cancelacion: null
    },

    {
        id: 102,
        cliente_id: 26,
        cliente: 'Cliente QA 02',
        documento: '990000002',
        ruta_id: 4,
        ruta: 'Ruta Centro',
        ruta_activa: true,
        ciudad_id: 1,
        ciudad: 'Pereira',
        monto: '200000.00',
        tasa_interes: '10.00',
        num_cuotas: 4,
        periodicidad: 'quincenal',
        fecha_desembolso: '2026-11-10',
        estado: 'activo',
        estado_consulta: 'mora',
        cancelado_por: null,
        cancelado_en: null,
        motivo_cancelacion: null,
        tipo_cancelacion: null
    },

    {
        id: 103,
        cliente_id: 27,
        cliente: 'Cliente QA 03',
        documento: '990000003',
        ruta_id: 3,
        ruta: 'Ruta Norte',
        ruta_activa: true,
        ciudad_id: 1,
        ciudad: 'Pereira',
        monto: '150000.00',
        tasa_interes: '10.00',
        num_cuotas: 3,
        periodicidad: 'semanal',
        fecha_desembolso: '2026-11-01',
        estado: 'pagado',
        estado_consulta: 'pagado',
        cancelado_por: null,
        cancelado_en: null,
        motivo_cancelacion: null,
        tipo_cancelacion: null
    },

    {
        id: 104,
        cliente_id: 28,
        cliente: 'Cliente QA 04',
        documento: '990000004',
        ruta_id: 5,
        ruta: 'Ruta Sur',
        ruta_activa: false,
        ciudad_id: 2,
        ciudad: 'Dosquebradas',
        monto: '120000.00',
        tasa_interes: '10.00',
        num_cuotas: 3,
        periodicidad: 'semanal',
        fecha_desembolso: '2026-12-02',
        estado: 'cancelado',
        estado_consulta: 'cancelado',
        cancelado_por: 1,
        cancelado_en: '2026-12-03T15:00:00.000Z',
        motivo_cancelacion: 'Registro ficticio de prueba',
        tipo_cancelacion: 'error_registro'
    }

]


// Detalle ficticio para pruebas del modal

export const creditoDetalleMock = {

    ...creditosMock[0],

    usuario_id: 2,
    creado_en: '2026-12-01T14:00:00.000Z',
    actualizado_en: '2026-12-08T15:00:00.000Z',

    total_credito: '110000.00',
    total_pagado: '55000.00',
    saldo_pendiente: '55000.00',
    cuotas_pagadas: 1,
    cuotas_pendientes: 1,
    tiene_pagos: true,

    cuotas: [

        {
            id: 501,
            numero_cuota: 1,
            fecha_vencimiento: '2026-12-08',
            valor: '55000.00',
            estado: 'pagada',
            estado_consulta: 'pagada',
            total_pagado: '55000.00',
            saldo_pendiente: '0.00'
        },

        {
            id: 502,
            numero_cuota: 2,
            fecha_vencimiento: '2026-12-15',
            valor: '55000.00',
            estado: 'pendiente',
            estado_consulta: 'pendiente',
            total_pagado: '0.00',
            saldo_pendiente: '55000.00'
        }

    ]

}
