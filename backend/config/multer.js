
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

//Configuramos dónde y cómo se guardan las imágenes
const almacenamiento = multer.diskStorage({

  //Carpeta de destino
  destination: (req, file, callback) => {
    callback(null, path.join(__dirname, '..', 'uploads'));
  },

  //Nombre único para evitar sobrescribir imágenes
  filename: (req, file, callback) => {
    const extensiones = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif'
    };

    const extension = extensiones[file.mimetype];

    const nombreArchivo =
      Date.now() + '-' + crypto.randomBytes(8).toString('hex') + extension;

    callback(null, nombreArchivo);
  }

});

//Aceptamos los siguientes formatos de imagen
const filtroImagenes = (req, file, callback) => {

  console.log('Campo recibido por Multer:', file.fieldname);

  const tiposPermitidos = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ];

  if (tiposPermitidos.includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(new Error('Formato de imagen no permitido.'));
  }

};

//Configuración general de Multer
const subirImagen = multer({
  storage: almacenamiento,
  fileFilter: filtroImagenes,
  limits: {
    fileSize: 10 * 1024 * 1024 //Establecemos un máximo 5 MB para las fotos
  }
});

module.exports = subirImagen;
