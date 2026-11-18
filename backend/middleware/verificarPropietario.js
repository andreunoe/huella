
const pool = require('../db');

// Middleware para comprobar que una experiencia pertenece
// al usuario que ha iniciado sesión.
async function verificarPropietario(req, res, next) {
  try {
    // Obtener el ID de la experiencia desde la URL.
    const experienciaId = Number(req.params.id);

    // Comprobar que el ID es un número entero positivo.
    if (!Number.isSafeInteger(experienciaId) || experienciaId <= 0) {
      return res.status(400).json({
        mensaje: 'El identificador de la experiencia no es válido.'
      });
    }

    // Buscar quién es el propietario de la experiencia.
    const resultado = await pool.query(
      'SELECT usuario_id FROM experiencias WHERE id = $1',
      [experienciaId]
    );

    // Comprobar que la experiencia existe.
    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: 'La experiencia no existe.'
      });
    }

    // Obtener el ID del propietario y el del usuario autenticado.
    const propietarioId = Number(resultado.rows[0].usuario_id);
    const usuarioId = Number(req.usuario.id);

    // Comprobar que ambos identificadores coinciden.
    if (propietarioId !== usuarioId) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para modificar esta experiencia.'
      });
    }

    // El usuario es el propietario: continuar.
    next();

  } catch (error) {
    console.error('Error al comprobar la propiedad:', error.message);

    return res.status(500).json({
      mensaje: 'No se ha podido comprobar la propiedad de la experiencia.'
    });
  }
}

// Exportar el middleware.
module.exports = verificarPropietario;
