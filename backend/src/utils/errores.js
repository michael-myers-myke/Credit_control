class ErrorNegocio extends Error {

    constructor(
        message,
        status,
        codigo = null,
        detalles = null
    ) {

        super(message);

        this.name = 'ErrorNegocio';
        this.status = status;
        this.codigo = codigo;
        this.detalles = detalles;

    }

}


module.exports = {
    ErrorNegocio
};