const pool = require('../db/pool');



//Funcion del modelo (crear Usuario)
const crearUsuario = async (nombre, email, password) => {
    const response = await pool.query(
        "INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1, $2, $3, 'cobrador') RETURNING *",
        [nombre, email, password]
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



//Funcion del modelo (buscar Usuario por email)
const buscarUsuarioPorEmail = async (email) => {
    const response = await pool.query(
        `SELECT id, nombre, email, rol,activo, creado_en, password_hash
         FROM usuarios WHERE email = $1`,
        [email]
    );
    return response.rows[0];
};






//Funcion del modelo (desactivar Usuario por Id)
const desactivarUsuario = async (id) => {
    const response = await pool.query(
        'UPDATE usuarios SET activo = false WHERE id = $1 RETURNING id',
        [id]
    );
    return response.rows[0];
};





module.exports = {
    crearUsuario,
    listarUsuarios,
    obtenerUsuarioPorId,
    actualizarUsuario,
    buscarUsuarioPorEmail,
    desactivarUsuario
}