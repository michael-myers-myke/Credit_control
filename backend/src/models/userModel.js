const pool = require('../db/pool');



//Funcion del modelo (crear Usuario)
const crearUsuario = async (nombre, email, password, rol) => {
    const response = await pool.query(
        "INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1, $2, $3, $4) RETURNING *",
        [nombre, email, password, rol]
    )
    return response.rows[0];
}


//Funcion del modelo (Listar Usuarios)
const listarUsuarios = async () => {
    const response = await pool.query(
        'SELECT id, nombre, email, rol FROM usuarios ORDER BY id'
    );
    return response.rows;
};



//Funcion del modelo (Listar Usuario por Id)
const obtenerUsuarioPorId = async (id) => {
    const response = await pool.query(
        'SELECT id, nombre, email, rol FROM usuarios WHERE id = $1',
        [id]
    );
    return response.rows[0];
};


//Funcion del modelo (actualizar Usuario por Id)
const actualizarUsuario = async (id, nombre, email, rol) => {
    const response = await pool.query(
        `UPDATE usuarios
         SET nombre = $1, email = $2, rol = $3
         WHERE id = $4
         RETURNING id, nombre, email, rol`,
        [nombre, email, rol, id]
    );
    return response.rows[0];
};



//Funcion del modelo (eliminar Usuario por Id)
const eliminarUsuario = async (id) => {
    const response = await pool.query(
        'DELETE FROM usuarios WHERE id = $1 RETURNING id',
        [id]
    );
    return response.rows[0];
};




module.exports = {
    crearUsuario,
    listarUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    eliminarUsuario
}