const mensajes = {
    REGISTRO_GASTOS_QA_DESHABILITADO: 'Las escrituras de gastos están deshabilitadas en este entorno.',
    SALDO_INSUFICIENTE: 'El saldo disponible es insuficiente.',
    DIA_CERRADO: 'Existe un cierre que impide registrar este gasto.',
    CIERRES_VIGENTES: 'Existen cierres vigentes que impiden anular el gasto.',
    RUTA_INACTIVA: 'La ruta está inactiva.',
    FECHA_OPERACION_DESACTUALIZADA: 'La fecha original ya no corresponde al día actual.',
    OPERACION_RECHAZADA: 'La operación fue rechazada y requiere revisión administrativa.',
    OPERACION_DESCARTADA: 'La operación fue descartada. Verifica su resolución.',
    IDEMPOTENCIA_INCOMPATIBLE: 'El UUID está asociado a otros datos.',
    CONFLICTO_CONCURRENTE: 'Existe una operación concurrente. Consulta el resultado antes de repetir.',
    GASTO_YA_ANULADO: 'El gasto ya fue anulado.',
    OPERACION_REGISTRADA: 'Una operación registrada no puede descartarse.'
}
export const gastoError = error => {
    const data = error?.response?.data
    return mensajes[data?.codigo] || (typeof data?.message === 'string' && data.message) ||
        (typeof error?.message === 'string' && error.message) || 'No fue posible completar la solicitud.'
}
export const mensajeRechazo = codigo => mensajes[codigo] || codigo || 'Operación rechazada.'
