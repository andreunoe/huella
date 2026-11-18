
// Middleware para comprobar el rol del usuario
function verificarRol(rolPermitido) {

  return (req, res, next) => {

    // Comprobar que el usuario está autenticado
    if (!req.usuario) {
      return res.status(401).json({
        mensaje: 'Debes iniciar sesión.'
      });
    }

    // Comprobar que tiene el rol necesario
    if (req.usuario.rol !== rolPermitido) {
      return res.status(403).json({
        mensaje: 'No tienes permisos para realizar esta acción.'
      });
    }

    // El usuario tiene permisos: continuar
    next();
  };
}

// Exportar el middleware
module.exports = verificarRol;
