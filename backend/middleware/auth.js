
const jwt = require('jsonwebtoken');

//Middleware para verificar el token JWT
function verificarToken(req, res, next) {

  //Obtenemos el token de la cabecera Authorization
  const authorization = req.headers.authorization;

  //Comprobamos que se ha enviado la cabecera
  if (!authorization) {
    return res.status(401).json({
      mensaje: 'Debes iniciar sesión para acceder a este recurso.'
    });
  }

  //Comprobamos que utiliza el formato Bearer
  const partes = authorization.split(' ');

  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({
      mensaje: 'Formato de token no válido.'
    });
  }

  const token = partes[1];

  //Comprobamos que existe una clave secreta
  if (!process.env.JWT_SECRET) {
    console.error('No se ha configurado JWT_SECRET.');

    return res.status(500).json({
      mensaje: 'Error de configuración del servidor.'
    });
  }

  try {
    //Verificamos la firma y la validez del token
    const datosUsuario = jwt.verify(
      token,
      process.env.JWT_SECRET
    );
    //Guardamos los datos del usuario en la petición
    req.usuario = datosUsuario;
    //Continuamos hacia la ruta solicitada
    next();

  } catch (error) {

    return res.status(401).json({
      mensaje: 'El token no es válido o ha caducado.'
    });

  }
}

// Middleware para identificar al usuario si ha iniciado sesión,
// pero permitir el acceso a visitantes sin sesión.
function verificarTokenOpcional(req, res, next) {

  const authorization = req.headers.authorization;

  // Si no hay token, continuamos como visitante anónimo.
  if (!authorization) {
    req.usuario = null;
    return next();
  }

  const partes = authorization.split(' ');

  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({
      mensaje: 'Formato de token no válido.'
    });
  }

  if (!process.env.JWT_SECRET) {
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

//Exportamos el middleware para utilizarlo en server.js
module.exports = verificarToken;
module.exports.verificarTokenOpcional = verificarTokenOpcional;
