
//Middleware para comprobar el rol del usuario
function verificarRol(rolPermitido) {

  return (req, res, next) => {

    //Comprobamos que el usuario ha inciado sesión
    if (!req.usuario) {
      return res.status(401).json({
        mensaje: 'Debes iniciar sesión.'
      });
    }

    //Comprobamos que tiene el rol necesario
    if (req.usuario.rol !== rolPermitido) {
      return res.status(403).json({
        mensaje: 'No tienes permisos para realizar esta acción.'
      });
    }

    //Si el usuario tiene permisos, continuamos
    next();
  };
}

//Exportamos el middleware
module.exports = verificarRol;
