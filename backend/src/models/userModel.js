const pool = require('../db/pool');


const crearUsuario = async (nombre, email, password, rol) => {
    const response = await pool.query (
        "INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1, $2, $3, $4) RETURNING *",
        [nombre, email, password, rol]
    )
    return response.rows[0];
}

module.exports = {
    crearUsuario,
}