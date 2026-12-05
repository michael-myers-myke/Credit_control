
const pool = require('../db/pool');



//Funcion para crear las rutas (Cobros)
const crearRuta = async (nombre, id_ciudad, cobrador_id) => {
    const response = await pool.query(
        "INSERT INTO rutas (nombre, id_ciudad, cobrador_id) VALUES ($1, $2, $3) RETURNING *",
        [nombre, id_ciudad, cobrador_id]
    );
    return response.rows[0];
};


//Funcion para listar todas las rutas (Cobros)
const listarRutas = async () => {
    const response = await pool.query(
        "SELECT * FROM rutas ORDER BY id"
    )
    return response.rows;
};


//Funcion para listar las rutas por id (Cobros)
const listarRutasPorId = async (id) => {
    const response = await pool.query(
        "SELECT * from rutas WHERE id = $1",
        [id]
    );

    return response.rows[0];
};

//Funcion para actualizar las rutas por id (Cobros)
const actualizarRuta = async (id, nombre) => {
    const response = await pool.query(
        "UPDATE rutas SET nombre = $1 WHERE id = $2 RETURNING *",
        [nombre, id]
    );

    return response.rows[0];
};



module.exports = {
    crearRuta,
    listarRutas,
    listarRutasPorId,
    actualizarRuta
}