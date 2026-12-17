const { ErrorNegocio } = require('./errores');

const {
    validarMontoPositivo,
    aCentavos,
    aTexto
} = require('./dinero');

const {
    validarClaveIdempotencia
} = require('./idempotencia');

const {
    validarId
} = require('./contextoFinanciero');

const {
    esFechaValida
} = require('./fechas');


const CATEGORIAS_GASTOS = Object.freeze([
    'Transporte',
    'Combustible',
    'Alimentación',
    'Mantenimiento',
    'Papelería',
    'Comunicaciones',
    'Administrativos',
    'Otros'
]);


const normalizarId = (valor) => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor)) ||
        !validarId(Number(valor))
    ) {
        throw new ErrorNegocio(
            'El identificador no es válido',
            400,
            'ID_INVALIDO'
        );
    }

    return Number(valor);
};


const normalizarDescripcion = (descripcion) => {

    if (typeof descripcion !== 'string') {
        throw new ErrorNegocio(
            'La descripción es obligatoria',
            400,
            'DESCRIPCION_INVALIDA'
        );
    }

    const texto = descripcion.trim();

    if (
        !texto ||
        [...texto].length > 200 ||
        texto.includes('\u0000')
    ) {
        throw new ErrorNegocio(
            'La descripción debe contener entre 1 y 200 caracteres',
            400,
            'DESCRIPCION_INVALIDA'
        );
    }

    return texto;
};


const normalizarCategoria = (categoria) => {

    if (typeof categoria !== 'string') {
        throw new ErrorNegocio(
            'La categoría es obligatoria',
            400,
            'CATEGORIA_INVALIDA'
        );
    }

    const normalizada = CATEGORIAS_GASTOS.find(
        valor =>
            valor.toLowerCase() ===
            categoria.trim().toLowerCase()
    );

    if (!normalizada) {
        throw new ErrorNegocio(
            'La categoría no está autorizada',
            400,
            'CATEGORIA_INVALIDA'
        );
    }

    return normalizada;
};


const normalizarMotivo = (motivo) => {

    if (typeof motivo !== 'string') {
        throw new ErrorNegocio(
            'El motivo es obligatorio',
            400,
            'MOTIVO_INVALIDO'
        );
    }

    const texto = motivo.trim();
    const longitud = [...texto].length;

    if (
        longitud < 10 ||
        longitud > 500 ||
        texto.includes('\u0000')
    ) {
        throw new ErrorNegocio(
            'El motivo debe contener entre 10 y 500 caracteres',
            400,
            'MOTIVO_INVALIDO'
        );
    }

    return texto;
};


const normalizarDatosGasto = ({
    rutaId,
    descripcion,
    monto,
    categoria,
    fechaOperacion
}) => {

    if (
        typeof fechaOperacion !== 'string' ||
        !esFechaValida(fechaOperacion)
    ) {
        throw new ErrorNegocio(
            'fecha_operacion debe tener formato YYYY-MM-DD',
            400,
            'FECHA_INVALIDA'
        );
    }

    return {
        rutaId: normalizarId(rutaId),
        descripcion: normalizarDescripcion(descripcion),
        monto: aTexto(validarMontoPositivo(monto)),
        categoria: normalizarCategoria(categoria),
        fechaOperacion
    };
};


const coincidenDatosGasto = (operacion, datos) => {

    return (
        operacion.ruta_id === datos.rutaId &&
        operacion.descripcion === datos.descripcion &&
        aCentavos(operacion.monto) === aCentavos(datos.monto) &&
        operacion.categoria === datos.categoria &&
        operacion.fecha_operacion === datos.fechaOperacion
    );
};


module.exports = {
    CATEGORIAS_GASTOS,
    normalizarId,
    normalizarDescripcion,
    normalizarCategoria,
    normalizarMotivo,
    normalizarDatosGasto,
    coincidenDatosGasto,
    validarClaveIdempotencia
};