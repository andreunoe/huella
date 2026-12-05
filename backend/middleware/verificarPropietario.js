
const pool = require('../db');

//Middleware para comprobar que una experiencia pertenece al usuario que ha iniciado l sesión
async function verificarPropietario(req, res, next) {
  try {
    //Obtenemos el id de la experiencia desde el enlace
    const experienciaId = Number(req.params.id);

    //Comprobamos que el ID es un número entero positivo
    if (!Number.isSafeInteger(experienciaId) || experienciaId <= 0) {
      return res.status(400).json({
        mensaje: 'El identificador de la experiencia no es válido.'
      });
    }

    //Buscamos quién es el propietario de la experiencia
    const resultado = await pool.query(
      'SELECT usuario_id FROM experiencias WHERE id = $1',
      [experienciaId]
    );

    //Comprobamos que la experiencia existe
    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: 'La experiencia no existe.'
      });
    }

    //Obtenemos el id del propietario y el del usuario que ha iniciado sesión
    const propietarioId = Number(resultado.rows[0].usuario_id);
    const usuarioId = Number(req.usuario.id);

    //Comprobamos que ambos identificadores coinciden
    if (propietarioId !== usuarioId) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para modificar esta experiencia.'
      });
    }

    //Si el usuario es el propietario, continuamos
    next();

  } catch (error) {
    console.error('Error al comprobar la propiedad:', error.message);

    return res.status(500).json({
      mensaje: 'No se ha podido comprobar la propiedad de la experiencia.'
    });
  }
}

//Exportamos el middleware
module.exports = verificarPropietario;
