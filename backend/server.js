
/*const express = require('express');

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de Huella funcionando correctamente'
  });
});

app.listen(PORT, () => {
  console.log(`Servidor de Huella escuchando en http://localhost:${PORT}`);
});*/
require('dotenv').config();

const express = require('express');
const pool = require('./db');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const verificarToken = require('./middleware/auth');
const verificarRol = require('./middleware/verificarRol');
const verificarPropietario = require('./middleware/verificarPropietario');

const app = express();
const PORT = 3000;

app.use(cors());
// Permite recibir datos en formato JSON
app.use(express.json());

// Ruta inicial para comprobar que la API funciona
app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de Huella funcionando correctamente'
  });
});

// Ruta de prueba protegida mediante autenticación JWT
app.get('/api/privada', verificarToken, (req, res) => {
  res.json({
    mensaje: '¡Acceso autorizado! El token es válido.',
    usuario: req.usuario
  });
});

// Ruta de prueba exclusiva para administradores
app.get('/api/admin', verificarToken, verificarRol('admin'),
  (req, res) => {
    res.json({
      mensaje: '¡Acceso autorizado! Eres administrador.',
      usuario: req.usuario
    });
  }
);

// Comprueba la conexión con PostgreSQL
app.get('/api/health/db', async (req, res) => {
  try {
    //const resultado = await pool.query('SELECT NOW() AS fecha');
    const resultado = await pool.query(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
    `);
    res.json({
      mensaje: 'Conexión con PostgreSQL correcta',
      baseDatos: 'huella',
      //fecha: resultado.rows[0].fecha
      tablas: resultado.rows.map(fila => fila.tablename)
    });
  } catch (error) {
    console.error('Error al conectar con PostgreSQL:', error.message);
    res.status(500).json({
      mensaje: 'No se pudo conectar con PostgreSQL'
    });
  }
});


// Obtener todas las experiencias con su usuario y sus fotografías
app.get('/api/experiencias', async (req, res) => {
  try {
    const consulta = `
      SELECT
        e.id,
        e.usuario_id,
        e.titulo,
        e.descripcion,
        e.ubicacion,
        e.latitud,
        e.longitud,
        e.estado,
        e.fecha_experiencia,
        e.fecha_creacion,
        u.nombre AS usuario_nombre,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', f.id,
                'url', f.url,
                'descripcion', f.descripcion,
                'fecha_creacion', f.fecha_creacion
              )
              ORDER BY f.fecha_creacion
            )
            FROM fotos f
            WHERE f.experiencia_id = e.id
          ),
          '[]'::json
        ) AS fotos
      FROM experiencias e
      INNER JOIN usuarios u ON e.usuario_id = u.id
      ORDER BY e.fecha_creacion DESC;
    `;

    const resultado = await pool.query(consulta);

    res.json({
      total: resultado.rowCount,
      experiencias: resultado.rows
    });

  } catch (error) {
    console.error('Error al consultar experiencias:', error.message);

    res.status(500).json({
      mensaje: 'Error al obtener las experiencias'
    });
  }
});


// Crear una nueva experiencia (requiere autenticación)
/*app.post('/api/experiencias', verificarToken, async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      ubicacion,
      latitud,
      longitud,
      estado,
      fecha_experiencia
    } = req.body;

    // Comprobar que el título está presente
    if (typeof titulo !== 'string' || !titulo.trim()) {
      return res.status(400).json({
        mensaje: 'El título de la experiencia es obligatorio.'
      });
    }

    // Obtener el identificador del usuario desde el token JWT
    const usuarioId = req.usuario.id;

    // Guardar la experiencia en PostgreSQL
    const resultado = await pool.query(
      `INSERT INTO experiencias
       (usuario_id, titulo, descripcion, ubicacion,
        latitud, longitud, estado, fecha_experiencia)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        usuarioId,
        titulo.trim(),
        descripcion || null,
        ubicacion || null,
        latitud ?? null,
        longitud ?? null,
        estado || 'guardada',
        fecha_experiencia || null
      ]
    );

    // Devolver la experiencia creada
    res.status(201).json({
      mensaje: 'Experiencia creada correctamente.',
      experiencia: resultado.rows[0]
    });

  } catch (error) {
    console.error('Error al crear experiencia:', error.message);

    res.status(500).json({
      mensaje: 'No se ha podido crear la experiencia.'
    });
  }
});*/

// Crear una nueva experiencia (requiere autenticación)
app.post('/api/experiencias', verificarToken, async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      ubicacion,
      categoria,
      visibilidad,
      latitud,
      longitud,
      estado,
      fecha_experiencia
    } = req.body;

    // Comprobar que el título está presente
    if (typeof titulo !== 'string' || !titulo.trim()) {
      return res.status(400).json({
        mensaje: 'El título de la experiencia es obligatorio.'
      });
    }

    // Comprobar que la visibilidad es válida
    const visibilidadFinal = visibilidad || 'privada';

    if (!['publica', 'privada'].includes(visibilidadFinal)) {
      return res.status(400).json({
        mensaje: 'La visibilidad debe ser pública o privada.'
      });
    }

    // Obtener el identificador del usuario desde el token JWT
    const usuarioId = req.usuario.id;

    // Guardar la experiencia en PostgreSQL
    const resultado = await pool.query(
      `INSERT INTO experiencias
       (usuario_id, titulo, descripcion, ubicacion,
        categoria, visibilidad, latitud, longitud,
        estado, fecha_experiencia)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        usuarioId,
        titulo.trim(),
        descripcion || null,
        ubicacion || null,
        categoria || null,
        visibilidadFinal,
        latitud ?? null,
        longitud ?? null,
        estado || 'guardada',
        fecha_experiencia || null
      ]
    );

    res.status(201).json({
      mensaje: 'Experiencia creada correctamente.',
      experiencia: resultado.rows[0]
    });

  } catch (error) {
    console.error('Error al crear experiencia:', error.message);

    res.status(500).json({
      mensaje: 'No se ha podido crear la experiencia.'
    });
  }
});



// Ruta de prueba para comprobar la propiedad de una experiencia
app.get(
  '/api/experiencias/:id/comprobar-propiedad',
  verificarToken,
  verificarPropietario,
  (req, res) => {
    res.json({
      mensaje: '¡Acceso autorizado! La experiencia pertenece al usuario autenticado.',
      usuario: req.usuario
    });
  }
);


// Modificar una experiencia (requiere autenticación y ser propietario)
app.put(
  '/api/experiencias/:id',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      // Obtener los datos que se quieren modificar.
      const {
        titulo,
        descripcion,
        ubicacion,
        latitud,
        longitud,
        estado,
        fecha_experiencia
      } = req.body;

      // Comprobar que el título está presente y es válido.
      if (typeof titulo !== 'string' || !titulo.trim()) {
        return res.status(400).json({
          mensaje: 'El título de la experiencia es obligatorio.'
        });
      }

      // Actualizar la experiencia en PostgreSQL.
      const resultado = await pool.query(
        `UPDATE experiencias
         SET titulo = $1,
             descripcion = $2,
             ubicacion = $3,
             latitud = $4,
             longitud = $5,
             estado = $6,
             fecha_experiencia = $7
         WHERE id = $8
         RETURNING *`,
        [
          titulo.trim(),
          descripcion || null,
          ubicacion || null,
          latitud ?? null,
          longitud ?? null,
          estado || 'guardada',
          fecha_experiencia || null,
          Number(req.params.id)
        ]
      );

      // Devolver la experiencia modificada.
      res.status(200).json({
        mensaje: 'Experiencia modificada correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al modificar experiencia:', error.message);

      res.status(500).json({
        mensaje: 'No se ha podido modificar la experiencia.'
      });
    }
  }
);


// Eliminar una experiencia (requiere autenticación y ser propietario)
app.delete(
  '/api/experiencias/:id',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      // Obtener el identificador de la experiencia desde la URL.
      const experienciaId = Number(req.params.id);

      // Eliminar la experiencia de PostgreSQL.
      const resultado = await pool.query(
        `DELETE FROM experiencias
         WHERE id = $1
         RETURNING id, titulo`,
        [experienciaId]
      );

      // Devolver una respuesta indicando que se ha eliminado.
      res.status(200).json({
        mensaje: 'Experiencia eliminada correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al eliminar experiencia:', error.message);

      res.status(500).json({
        mensaje: 'No se ha podido eliminar la experiencia.'
      });
    }
  }
);




// Registrar un nuevo usuario
app.post('/api/usuarios/registro', async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    // Comprobar que se han recibido todos los campos
    if (
      typeof nombre !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !nombre.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        mensaje: 'Debes introducir nombre, email y contraseña.'
      });
    }

    // Normalizar los datos de texto
    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim().toLowerCase();

    // Comprobar si el email ya está registrado
    const usuarioExistente = await pool.query(
      'SELECT id FROM usuarios WHERE email = $1',
      [emailLimpio]
    );

    if (usuarioExistente.rowCount > 0) {
      return res.status(409).json({
        mensaje: 'Ya existe un usuario registrado con ese email.'
      });
    }

    // Generar un hash seguro de la contraseña
    const passwordHash = await bcrypt.hash(password, 10);

    // Guardar el nuevo usuario en PostgreSQL
    const resultado = await pool.query(
      `INSERT INTO usuarios (nombre, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nombre, email, rol, fecha_creacion`,
      [nombreLimpio, emailLimpio, passwordHash]
    );

    // Devolver los datos del usuario, nunca su contraseña ni su hash
    res.status(201).json({
      mensaje: 'Usuario registrado correctamente.',
      usuario: resultado.rows[0]
    });

  } catch (error) {
    // Protección adicional frente a emails duplicados simultáneos
    if (error.code === '23505') {
      return res.status(409).json({
        mensaje: 'Ya existe un usuario registrado con ese email.'
      });
    }

    console.error('Error al registrar usuario:', error.message);

    res.status(500).json({
      mensaje: 'No se ha podido registrar el usuario.'
    });
  }
});


// Iniciar sesión de un usuario
app.post('/api/usuarios/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Comprobar que se han recibido los campos necesarios
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        mensaje: 'Debes introducir el email y la contraseña.'
      });
    }

    // Comprobar que existe una clave secreta para JWT
    if (!process.env.JWT_SECRET) {
      console.error('No se ha configurado JWT_SECRET.');
      return res.status(500).json({
        mensaje: 'Error de configuración del servidor.'
      });
    }

    // Normalizar el email
    const emailLimpio = email.trim().toLowerCase();

    // Buscar al usuario en PostgreSQL
    const resultado = await pool.query(
      `SELECT id, nombre, email, password_hash, rol, fecha_creacion
       FROM usuarios
       WHERE email = $1`,
      [emailLimpio]
    );

    // Comprobar si existe el usuario
    if (resultado.rowCount === 0) {
      return res.status(401).json({
        mensaje: 'Email o contraseña incorrectos.'
      });
    }

    const usuario = resultado.rows[0];

    // Comparar la contraseña con el hash almacenado
    const passwordCorrecta = await bcrypt.compare(
      password,
      usuario.password_hash
    );

    if (!passwordCorrecta) {
      return res.status(401).json({
        mensaje: 'Email o contraseña incorrectos.'
      });
    }

    // Crear el token JWT
    const token = jwt.sign(
      {
        id: usuario.id,
        rol: usuario.rol
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '2h'
      }
    );

    // Devolver el token y los datos públicos del usuario
    res.status(200).json({
      mensaje: 'Inicio de sesión correcto.',
      token: token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        fecha_creacion: usuario.fecha_creacion
      }
    });

  } catch (error) {
    console.error('Error al iniciar sesión:', error.message);

    res.status(500).json({
      mensaje: 'No se ha podido iniciar sesión.'
    });
  }
});

// Inicia el servidor
app.listen(PORT, () => {
  console.log(`Servidor de Huella escuchando en http://localhost:${PORT}`);
});
