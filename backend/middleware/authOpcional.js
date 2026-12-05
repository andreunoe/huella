
const jwt = require('jsonwebtoken');

//Nos permite acceder tanto a visitantes como a usuarios autenticados
function verificarTokenOpcional(req, res, next) {

  const authorization = req.headers.authorization;

  //Si no se envía token, continúa como visitante
  if (!authorization) {
    req.usuario = null;
    return next();
  }

  //Comprobamos el formato Bearer
  const partes = authorization.split(' ');

  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({
      mensaje: 'Formato de token no válido.'
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error('No se ha configurado JWT_SECRET.');

    return res.status(500).json({
      mensaje: 'Error de configuración del servidor.'
    });
  }

  try {
    const datosUsuario = jwt.verify(
      partes[1],
      process.env.JWT_SECRET
    );

    req.usuario = datosUsuario;
    next();

  } catch (error) {
    return res.status(401).json({
      mensaje: 'El token no es válido o ha caducado.'
    });
  }
}

module.exports = verificarTokenOpcional;
