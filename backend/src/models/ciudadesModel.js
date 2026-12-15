const pool = require('../db/pool');


//Funcion para crear una ciudad
const crearCiudad = async (nombre, pais) => {
    const response = await pool.query(
        "INSERT INTO ciudades (nombre, pais) VALUES ($1, $2) RETURNING *",
        [nombre, pais]
    )
    return response.rows[0];
}



//Funcion para listar todas las ciudades como admin
const listarCiudades = async () => {
    const response = await pool.query(
        "SELECT * FROM ciudades ORDER BY id"
    )
    return response.rows;
};


//Funcion para listar las ciudades por Id
const listarCiudadesPorId = async (id) => {
    const response = await pool.query (
        "SELECT * from ciudades WHERE id = $1",
        [id]
    );

    return response.rows[0];
};



//Funcion para actualizar Ciudad
const actualizarCiudad = async (id, nombre, pais) => {
    const response = await pool.query(
        "UPDATE ciudades SET nombre = $1, pais = $2 WHERE id = $3 RETURNING *",
        [nombre, pais, id]
    );

    return response.rows[0];
};

// Verificar si una ciudad existe
const existeCiudad = async (id, client = pool) => {

    const response = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM ciudades
            WHERE id = $1
        ) AS existe`,
        [id]
    );

    return response.rows[0].existe;

};


module.exports = {
    crearCiudad,
    listarCiudades,
    listarCiudadesPorId,
    actualizarCiudad,
    existeCiudad
}


