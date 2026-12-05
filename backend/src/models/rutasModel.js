
const pool = require('../db/pool');



//Funcion para crear las rutas (Cobros)
const crearRuta = async (nombre, id_ciudad, cobrador_id) => {
    const response = await pool.query(
        "INSERT INTO rutas (nombre, id_ciudad, cobrador_id) VALUES ($1, $2, $3) RETURNING *", 
        [nombre, id_ciudad, cobrador_id]
    );
    return response.rows[0];
};




module.exports = {
    crearRuta
}