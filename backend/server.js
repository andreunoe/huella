
require('dotenv').config();

const express = require('express');
const pool = require('./db');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const verificarToken = require('./middleware/auth');
const verificarTokenOpcional = verificarToken.verificarTokenOpcional;
//const verificarTokenOpcional = require('./middleware/authOpcional');
const verificarRol = require('./middleware/verificarRol');
const verificarPropietario = require('./middleware/verificarPropietario');
const subirImagen = require('./config/multer');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
// Permite recibir datos en formato JSON
app.use(express.json());
// Permite acceder a las imágenes almacenadas en uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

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


// Obtener experiencias públicas y las privadas del usuario autenticado
app.get(
  '/api/experiencias',
  verificarTokenOpcional,
  async (req, res) => {
    try {
      const consulta = `
        SELECT
          e.id,
          e.usuario_id,
          e.titulo,
          e.descripcion,
          e.ubicacion,
          e.categoria,
          e.visibilidad,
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
                  'fecha_creacion', f.fecha_creacion,
                  'es_portada', f.es_portada
                )
                ORDER BY f.es_portada DESC, f.fecha_creacion
              )
              FROM fotos f
              WHERE f.experiencia_id = e.id
            ),
            '[]'::json
          ) AS fotos
        FROM experiencias e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        WHERE
          e.visibilidad = 'publica'
          OR e.usuario_id = $1
        ORDER BY e.fecha_creacion DESC;
      `;

      const resultado = await pool.query(consulta, [
        req.usuario ? req.usuario.id : null
      ]);

      return res.json({
        total: resultado.rowCount,
        experiencias: resultado.rows
      });

    } catch (error) {
      console.error('Error al consultar experiencias:', error.message);

      return res.status(500).json({
        mensaje: 'Error al obtener las experiencias'
      });
    }
  }
);

// Obtener únicamente las experiencias públicas para la página Explorar
app.get(
  '/api/experiencias/explorar',
  verificarTokenOpcional,
  async (req, res) => {
    try {
      const consulta = `
  SELECT
    e.id,
    e.usuario_id,
    e.titulo,
    e.descripcion,
    e.ubicacion,
    e.categoria,
    e.visibilidad,
    e.latitud,
    e.longitud,
    e.estado,

    EXISTS (
      SELECT 1
      FROM public.experiencias_guardadas eg
      WHERE eg.experiencia_id = e.id
        AND eg.usuario_id = $1
    ) AS guardada,

    EXISTS (
      SELECT 1
      FROM public.experiencias_planificadas ep
      WHERE ep.experiencia_id = e.id
        AND ep.usuario_id = $1
    ) AS planificada,

    EXISTS (
      SELECT 1
      FROM public.experiencias copia
      WHERE copia.experiencia_origen_id = e.id
        AND copia.usuario_id = $1
        AND copia.estado = 'realizada'
    ) AS realizada,

    EXISTS (
      SELECT 1
      FROM public.experiencias copia
      WHERE copia.experiencia_origen_id = e.id
        AND copia.usuario_id = $1
        AND copia.estado IN ('en_curso', 'pausada')
    ) AS en_curso,

    CASE
  WHEN (
    e.usuario_id = $1
    AND e.estado = 'realizada'
  ) OR EXISTS (
    SELECT 1
    FROM public.experiencias copia
    WHERE copia.experiencia_origen_id = e.id
      AND copia.usuario_id = $1
      AND copia.estado = 'realizada'
  ) THEN 'realizada'

  WHEN EXISTS (
    SELECT 1
    FROM public.experiencias copia
    WHERE copia.experiencia_origen_id = e.id
      AND copia.usuario_id = $1
      AND copia.estado IN ('en_curso', 'pausada')
  ) THEN 'en_curso'

  WHEN EXISTS (
    SELECT 1
    FROM public.experiencias_planificadas ep
    WHERE ep.experiencia_id = e.id
      AND ep.usuario_id = $1
  ) THEN 'planificada'

  WHEN EXISTS (
    SELECT 1
    FROM public.experiencias_guardadas eg
    WHERE eg.experiencia_id = e.id
      AND eg.usuario_id = $1
  ) THEN 'guardada'

  ELSE NULL
END AS etiqueta,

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
            'fecha_creacion', f.fecha_creacion,
            'es_portada', f.es_portada
          )
          ORDER BY f.es_portada DESC, f.fecha_creacion
        )
        FROM fotos f
        WHERE f.experiencia_id = e.id
      ),
      '[]'::json
    ) AS fotos

  FROM experiencias e
  INNER JOIN usuarios u ON e.usuario_id = u.id
  WHERE e.visibilidad = 'publica'
  ORDER BY e.fecha_creacion DESC;
`;

      //const resultado = await pool.query(consulta);
      const usuarioId = req.usuario ? req.usuario.id : null;
      console.log('EJECUTANDO ENDPOINT EXPLORAR CON ETIQUETAS');
console.log('USUARIO ID:', usuarioId);
console.log('SQL CONTIENE ETIQUETA:', consulta.includes('AS etiqueta'));
      const resultado = await pool.query(consulta, [usuarioId]);

      return res.json({
        total: resultado.rowCount,
        experiencias: resultado.rows
      });

    } catch (error) {
      console.error('Error al obtener experiencias para Explorar:', error.message);

      return res.status(500).json({
        mensaje: 'Error al obtener las experiencias públicas'
      });
    }
  }
);

// Obtener únicamente las experiencias creadas por el usuario autenticado
app.get(
  '/api/experiencias/mis-experiencias',
  verificarToken,
  async (req, res) => {
    try {
      const consulta = `
        SELECT
          e.id,
          e.usuario_id,
          e.titulo,
          e.descripcion,
          e.ubicacion,
          e.categoria,
          e.visibilidad,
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
                  'fecha_creacion', f.fecha_creacion,
                  'es_portada', f.es_portada
                )
                ORDER BY f.es_portada DESC, f.fecha_creacion
              )
              FROM fotos f
              WHERE f.experiencia_id = e.id
            ),
            '[]'::json
          ) AS fotos
        FROM experiencias e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        WHERE e.usuario_id = $1
        ORDER BY e.fecha_creacion DESC;
      `;

      const resultado = await pool.query(consulta, [
        req.usuario.id
      ]);

      return res.json({
        total: resultado.rowCount,
        experiencias: resultado.rows
      });

    } catch (error) {
      console.error(
        'Error al consultar mis experiencias:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al obtener tus experiencias'
      });
    }
  }
);

// Obtener estadísticas de tiempo y distancia del usuario autenticado
app.get(
  '/api/experiencias/estadisticas',
  verificarToken,
  async (req, res) => {
    try {

      const consulta = `
        SELECT
          COALESCE(
            SUM(tiempo_acumulado_segundos),
            0
          ) AS tiempo_total_segundos,

          COALESCE(
            AVG(tiempo_acumulado_segundos),
            0
          ) AS tiempo_medio_segundos,

          COALESCE(
            SUM(distancia),
            0
          ) AS distancia_total,

          AVG(distancia) AS distancia_media

        FROM public.experiencias

        WHERE usuario_id = $1
          AND estado = 'realizada';
      `;

      const resultado = await pool.query(consulta, [
        req.usuario.id
      ]);

      return res.json(resultado.rows[0]);

    } catch (error) {

      console.error(
        'Error al obtener las estadísticas:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al obtener las estadísticas.'
      });
    }
  }
);

// ============================================
// COLECCIONES
// ============================================

// Obtener las colecciones del usuario autenticado
app.get(
  '/api/colecciones',
  verificarToken,
  async (req, res) => {
    try {
      const consulta = `
        SELECT
          c.id,
          c.usuario_id,
          c.nombre,
          c.descripcion,
          c.fecha_creacion,
          COUNT(ce.experiencia_id)::INTEGER AS total_experiencias
        FROM public.colecciones c
        LEFT JOIN public.coleccion_experiencias ce
          ON ce.coleccion_id = c.id
        WHERE c.usuario_id = $1
        GROUP BY c.id
        ORDER BY c.fecha_creacion DESC;
      `;

      const resultado = await pool.query(consulta, [
        req.usuario.id
      ]);

      return res.json({
        total: resultado.rowCount,
        colecciones: resultado.rows
      });

    } catch (error) {
      console.error(
        'Error al obtener colecciones:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al obtener tus colecciones'
      });
    }
  }
);


// Crear una nueva colección
app.post(
  '/api/colecciones',
  verificarToken,
  async (req, res) => {
    try {
      const { nombre, descripcion } = req.body;

      // Comprobar que el nombre no esté vacío
      if (!nombre || !nombre.trim()) {
        return res.status(400).json({
          mensaje: 'El nombre de la colección es obligatorio'
        });
      }

      // Comprobar la longitud del nombre
      if (nombre.trim().length > 100) {
        return res.status(400).json({
          mensaje: 'El nombre no puede superar los 100 caracteres'
        });
      }

      // Comprobar la longitud de la descripción
      if (descripcion && descripcion.length > 500) {
        return res.status(400).json({
          mensaje: 'La descripción no puede superar los 500 caracteres'
        });
      }

      const consulta = `
        INSERT INTO public.colecciones (
          usuario_id,
          nombre,
          descripcion
        )
        VALUES ($1, $2, $3)
        RETURNING *;
      `;

      const resultado = await pool.query(consulta, [
        req.usuario.id,
        nombre.trim(),
        descripcion ? descripcion.trim() : null
      ]);

      return res.status(201).json({
        mensaje: 'Colección creada correctamente',
        coleccion: resultado.rows[0]
      });

    } catch (error) {

      // Evitar nombres duplicados para un mismo usuario
      if (error.code === '23505') {
        return res.status(409).json({
          mensaje: 'Ya tienes una colección con ese nombre'
        });
      }

      console.error(
        'Error al crear colección:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al crear la colección'
      });
    }
  }
);
// Añadir una experiencia a una colección
app.post(
  '/api/colecciones/:id/experiencias',
  verificarToken,
  async (req, res) => {
    try {
      const coleccionId = parseInt(req.params.id, 10);
      const { experiencia_id } = req.body;

      // Validar el identificador de la colección
      if (!Number.isInteger(coleccionId) || coleccionId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la colección no es válido'
        });
      }

      // Validar el identificador de la experiencia
      const experienciaId = Number(experiencia_id);

      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido'
        });
      }

      // Comprobar que la colección pertenece al usuario
      const consultaColeccion = await pool.query(
        `SELECT id
         FROM public.colecciones
         WHERE id = $1 AND usuario_id = $2`,
        [coleccionId, req.usuario.id]
      );

      if (consultaColeccion.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La colección no existe'
        });
      }

      // Comprobar que la experiencia existe y es accesible
      const consultaExperiencia = await pool.query(
        `SELECT id
         FROM public.experiencias
         WHERE id = $1
         AND (visibilidad = 'publica' OR usuario_id = $2)`,
        [experienciaId, req.usuario.id]
      );

      if (consultaExperiencia.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe o no tienes acceso a ella'
        });
      }

      // Añadir la relación entre colección y experiencia
      const resultado = await pool.query(
        `INSERT INTO public.coleccion_experiencias (
           coleccion_id,
           experiencia_id
         )
         VALUES ($1, $2)
         ON CONFLICT (coleccion_id, experiencia_id) DO NOTHING
         RETURNING *`,
        [coleccionId, experienciaId]
      );

      if (resultado.rowCount === 0) {
        return res.status(409).json({
          mensaje: 'Esta experiencia ya está en la colección'
        });
      }

      return res.status(201).json({
        mensaje: 'Experiencia añadida a la colección correctamente',
        relacion: resultado.rows[0]
      });

    } catch (error) {
      console.error(
        'Error al añadir experiencia a la colección:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al añadir la experiencia a la colección'
      });
    }
  }
);
// Quitar una experiencia de una colección
app.delete(
  '/api/colecciones/:id/experiencias/:experienciaId',
  verificarToken,
  async (req, res) => {
    try {
      const coleccionId = parseInt(req.params.id, 10);
      const experienciaId = parseInt(req.params.experienciaId, 10);

      // Validar identificadores
      if (
        !Number.isInteger(coleccionId) ||
        coleccionId <= 0 ||
        !Number.isInteger(experienciaId) ||
        experienciaId <= 0
      ) {
        return res.status(400).json({
          mensaje: 'Los identificadores no son válidos'
        });
      }

      // Comprobar que la colección pertenece al usuario
      const consultaColeccion = await pool.query(
        `SELECT id
         FROM public.colecciones
         WHERE id = $1 AND usuario_id = $2`,
        [coleccionId, req.usuario.id]
      );

      if (consultaColeccion.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La colección no existe'
        });
      }

      // Eliminar únicamente la relación
      const resultado = await pool.query(
        `DELETE FROM public.coleccion_experiencias
         WHERE coleccion_id = $1
         AND experiencia_id = $2
         RETURNING *`,
        [coleccionId, experienciaId]
      );

      if (resultado.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no está en esta colección'
        });
      }

      return res.status(200).json({
        mensaje: 'Experiencia quitada de la colección correctamente'
      });

    } catch (error) {
      console.error(
        'Error al quitar experiencia de la colección:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al quitar la experiencia de la colección'
      });
    }
  }
);
// Obtener el detalle de una colección y sus experiencias
app.get(
  '/api/colecciones/:id',
  verificarToken,
  async (req, res) => {
    try {
      const coleccionId = parseInt(req.params.id, 10);

      if (!Number.isInteger(coleccionId) || coleccionId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la colección no es válido'
        });
      }

      // Comprobar que la colección pertenece al usuario
      const consultaColeccion = await pool.query(
        `SELECT id, usuario_id, nombre, descripcion, fecha_creacion
         FROM public.colecciones
         WHERE id = $1 AND usuario_id = $2`,
        [coleccionId, req.usuario.id]
      );

      if (consultaColeccion.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La colección no existe'
        });
      }

      // Obtener las experiencias de la colección
      const consultaExperiencias = await pool.query(
        `SELECT
          e.*,
          u.nombre AS usuario_nombre,
          ce.fecha_agregada,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', f.id,
                  'url', f.url,
                  'descripcion', f.descripcion,
                  'fecha_creacion', f.fecha_creacion,
                  'es_portada', f.es_portada
                )
                ORDER BY f.es_portada DESC, f.fecha_creacion
              )
              FROM public.fotos f
              WHERE f.experiencia_id = e.id
            ),
            '[]'::json
          ) AS fotos
        FROM public.coleccion_experiencias ce
        INNER JOIN public.experiencias e
          ON e.id = ce.experiencia_id
        INNER JOIN public.usuarios u
          ON u.id = e.usuario_id
        WHERE ce.coleccion_id = $1
          AND (
            e.visibilidad = 'publica'
            OR e.usuario_id = $2
          )
        ORDER BY ce.fecha_agregada DESC`,
        [coleccionId, req.usuario.id]
      );

      return res.json({
        coleccion: consultaColeccion.rows[0],
        total: consultaExperiencias.rowCount,
        experiencias: consultaExperiencias.rows
      });

    } catch (error) {
      console.error(
        'Error al obtener el detalle de la colección:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al obtener la colección'
      });
    }
  }
);
// Eliminar una colección
app.delete(
  '/api/colecciones/:id',
  verificarToken,
  async (req, res) => {
    try {
      const coleccionId = parseInt(req.params.id, 10);

      if (!Number.isInteger(coleccionId) || coleccionId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la colección no es válido'
        });
      }

      const resultado = await pool.query(
        `DELETE FROM public.colecciones
         WHERE id = $1 AND usuario_id = $2
         RETURNING *`,
        [coleccionId, req.usuario.id]
      );

      if (resultado.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La colección no existe'
        });
      }

      return res.status(200).json({
        mensaje: 'Colección eliminada correctamente'
      });

    } catch (error) {
      console.error(
        'Error al eliminar colección:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'Error al eliminar la colección'
      });
    }
  }
);

// Obtener las experiencias planificadas del usuario autenticado
app.get(
  '/api/experiencias/planificadas',
  verificarToken,
  async (req, res) => {
    try {
      // Obtener el identificador del usuario autenticado
      const usuarioId = req.usuario.id;

      // Consultar sus experiencias planificadas
      const resultado = await pool.query(
        `SELECT
            e.*,
            ep.fecha_planificacion,
            TO_CHAR(ep.fecha_prevista, 'YYYY-MM-DD') AS fecha_prevista,
            u.nombre AS usuario_nombre,
            (
              SELECT json_agg(f)
              FROM (
                SELECT
                  id,
                  url,
                  descripcion,
                  fecha_creacion,
                  es_portada
                FROM public.fotos
                WHERE experiencia_id = e.id
                ORDER BY es_portada DESC, fecha_creacion ASC
              ) f
            ) AS fotos
         FROM public.experiencias_planificadas ep
         INNER JOIN public.experiencias e
            ON e.id = ep.experiencia_id
         INNER JOIN public.usuarios u
            ON u.id = e.usuario_id
         WHERE ep.usuario_id = $1
         ORDER BY ep.fecha_prevista ASC`,
        [usuarioId]
      );

      return res.status(200).json({
        experiencias: resultado.rows
      });

    } catch (error) {
      console.error(
        'Error al obtener experiencias planificadas:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'No se han podido obtener las experiencias planificadas.'
      });
    }
  }
);
// Actualizar la fecha prevista de una experiencia planificada
app.put(
  '/api/experiencias/:id/planificar',
  verificarToken,
  async (req, res) => {
    try {
      const usuarioId = req.usuario.id;
      const experienciaId = Number(req.params.id);
      const { fecha_prevista } = req.body;

      // Comprobar que el identificador es válido
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar que se ha enviado una fecha
      if (
        typeof fecha_prevista !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha_prevista)
      ) {
        return res.status(400).json({
          mensaje: 'Debes indicar una fecha válida.'
        });
      }

      // Comprobar que la fecha existe realmente en el calendario
      const fechaComprobacion = new Date(`${fecha_prevista}T00:00:00.000Z`);

      if (
        Number.isNaN(fechaComprobacion.getTime()) ||
        fechaComprobacion.toISOString().slice(0, 10) !== fecha_prevista
      ) {
        return res.status(400).json({
          mensaje: 'La fecha indicada no es válida.'
        });
      }

      // Actualizar únicamente si la experiencia está planificada
      // por el usuario autenticado
      const resultado = await pool.query(
        `UPDATE public.experiencias_planificadas
         SET fecha_prevista = $1
         WHERE usuario_id = $2
           AND experiencia_id = $3
         RETURNING *`,
        [fecha_prevista, usuarioId, experienciaId]
      );

      if (resultado.rows.length === 0) {
        return res.status(404).json({
          mensaje: 'Esta experiencia no está en tu lista de planificadas.'
        });
      }

      return res.status(200).json({
        mensaje: 'La fecha prevista se ha actualizado correctamente.',
        planificacion: resultado.rows[0]
      });

    } catch (error) {
      console.error(
        'Error al actualizar la fecha prevista:',
        error.message
      );

      return res.status(500).json({
        mensaje: 'No se ha podido actualizar la fecha prevista.'
      });
    }
  }
);

// Obtener las experiencias guardadas por el usuario autenticado
app.get(
  '/api/experiencias/guardadas',
  verificarToken,
  async (req, res) => {
    try {
      // Obtener el identificador del usuario desde el token
      const usuarioId = req.usuario.id;

      // Consultar las experiencias guardadas y sus fotografías
      const resultado = await pool.query(
        `SELECT
            e.*,
            u.nombre AS usuario_nombre,
            eg.fecha_guardado,
            COALESCE(
              (
                SELECT json_agg(foto ORDER BY foto.es_portada DESC, foto.fecha_creacion ASC)
                FROM public.fotos foto
                WHERE foto.experiencia_id = e.id
              ),
              '[]'::json
            ) AS fotos
         FROM public.experiencias_guardadas eg
         INNER JOIN public.experiencias e
            ON e.id = eg.experiencia_id
         INNER JOIN public.usuarios u
            ON u.id = e.usuario_id
         WHERE eg.usuario_id = $1
         ORDER BY eg.fecha_guardado DESC`,
        [usuarioId]
      );

      return res.status(200).json({
        experiencias: resultado.rows
      });

    } catch (error) {
      console.error('Error al obtener experiencias guardadas:', error.message);

      return res.status(500).json({
        mensaje: 'No se han podido obtener las experiencias guardadas.'
      });
    }
  }
);



// Obtener el detalle de una experiencia concreta
app.get(
  '/api/experiencias/:id',
  verificarTokenOpcional,
  async (req, res) => {
    try {

      const id = Number(req.params.id);

      // Comprobar que el identificador es válido
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      const consulta = `
        SELECT
          e.id,
          e.usuario_id,
          e.titulo,
          e.descripcion,
          e.ubicacion,
          e.categoria,
          e.visibilidad,
          e.latitud,
          e.longitud,
          e.estado,
          e.fecha_experiencia,
          e.fecha_inicio,
          e.fecha_fin,
          e.fecha_creacion,
          e.tiempo_acumulado_segundos,
          e.dificultad,
          e.distancia,
          (
            SELECT COALESCE(
                json_agg(
                    json_build_object(
                        'latitud', rg.latitud,
                        'longitud', rg.longitud,
                        'fecha_registro', rg.fecha_registro
                    )
                    ORDER BY rg.fecha_registro ASC
                ),
                '[]'::json
            )
            FROM public.registros_experiencia rg
            WHERE rg.experiencia_id = e.id
                AND rg.tipo = 'gps'
            ) AS puntos_gps,
            (
            SELECT COUNT(*)
                FROM public.experiencias copia
                WHERE copia.experiencia_origen_id = e.id
                    AND copia.estado = 'realizada'
            ) AS total_realizaciones,
          -- Comprobar si el usuario autenticado ya ha guardado esta experiencia
          EXISTS (
            SELECT 1
            FROM public.experiencias_guardadas eg
            WHERE eg.experiencia_id = e.id
                AND eg.usuario_id = $2
          ) AS guardada,
          EXISTS (
            SELECT 1
            FROM public.experiencias_planificadas ep
            WHERE ep.experiencia_id = e.id
                AND ep.usuario_id = $2
          ) AS planificada,
          u.nombre AS usuario_nombre,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', f.id,
                  'url', f.url,
                  'descripcion', f.descripcion,
                  'fecha_creacion', f.fecha_creacion,
                  'es_portada', f.es_portada
                )
                ORDER BY f.es_portada DESC, f.fecha_creacion
              )
              FROM fotos f
              WHERE f.experiencia_id = e.id
            ),
            '[]'::json
          ) AS fotos
        FROM experiencias e
        INNER JOIN usuarios u ON e.usuario_id = u.id
        WHERE
          e.id = $1
          AND (
            e.visibilidad = 'publica'
            OR e.usuario_id = $2
          );
      `;

      const resultado = await pool.query(consulta, [
        id,
        req.usuario ? req.usuario.id : null
      ]);

      // Si no existe o es privada de otro usuario, no se muestra
      if (resultado.rows.length === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe o no tienes permiso para verla.'
        });
      }

      return res.json({
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al obtener el detalle:', error.message);

      return res.status(500).json({
        mensaje: 'Error al obtener la experiencia.'
      });
    }
  }
);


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


// Guardar una experiencia pública de otro usuario
app.post(
  '/api/experiencias/:id/guardar',
  verificarToken,
  async (req, res) => {
    try {
      // Obtener y validar el identificador de la experiencia
      const experienciaId = Number(req.params.id);

      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Obtener el usuario autenticado desde el token
      const usuarioId = req.usuario.id;

      // Comprobar que la experiencia existe
      const resultadoExperiencia = await pool.query(
        `SELECT id, usuario_id, visibilidad
         FROM public.experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (resultadoExperiencia.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      const experiencia = resultadoExperiencia.rows[0];

      // No permitir guardar experiencias propias
      if (experiencia.usuario_id === usuarioId) {
        return res.status(400).json({
          mensaje: 'No puedes guardar tu propia experiencia.'
        });
      }

      // Solo se pueden guardar experiencias públicas
      if (experiencia.visibilidad !== 'publica') {
        return res.status(404).json({
          mensaje: 'La experiencia no está disponible para guardar.'
        });
      }

      // Registrar la experiencia guardada
      const resultado = await pool.query(
        `INSERT INTO public.experiencias_guardadas
          (usuario_id, experiencia_id)
         VALUES ($1, $2)
         ON CONFLICT (usuario_id, experiencia_id) DO NOTHING
         RETURNING *`,
        [usuarioId, experienciaId]
      );

      // Comprobar si ya estaba guardada
      if (resultado.rowCount === 0) {
        return res.status(409).json({
          mensaje: 'Ya has guardado esta experiencia.'
        });
      }

      return res.status(201).json({
        mensaje: 'Experiencia guardada correctamente.',
        guardado: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al guardar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido guardar la experiencia.'
      });
    }
  }
);
// Quitar una experiencia de la lista de guardadas
app.delete('/api/experiencias/:id/guardar', verificarToken, async (req, res) => {
    try {
        const experienciaId = parseInt(req.params.id, 10);
        const usuarioId = req.usuario.id;

        // Comprobar que el ID sea válido
        if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador de la experiencia no es válido.'
            });
        }

        // Eliminar la relación entre el usuario y la experiencia guardada
        const resultado = await pool.query(
            `DELETE FROM public.experiencias_guardadas
             WHERE usuario_id = $1 AND experiencia_id = $2
             RETURNING *`,
            [usuarioId, experienciaId]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                mensaje: 'Esta experiencia no está en tu lista de guardadas.'
            });
        }

        return res.status(200).json({
            mensaje: 'La experiencia se ha quitado de tus guardadas.'
        });

    } catch (error) {
        console.error('Error al quitar experiencia de guardadas:', error);

        return res.status(500).json({
            mensaje: 'Error al quitar la experiencia de guardadas.'
        });
    }
});



// Planificar una experiencia
app.post(
  '/api/experiencias/:id/planificar',
  verificarToken,
  async (req, res) => {
    try {
      // Obtener y validar el identificador de la experiencia
      const experienciaId = Number(req.params.id);

      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Obtener y validar la fecha prevista
      const { fecha_prevista } = req.body;

      if (
        typeof fecha_prevista !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha_prevista)
      ) {
        return res.status(400).json({
          mensaje: 'Debes indicar una fecha prevista válida.'
        });
      }

      // Comprobar que la fecha existe realmente en el calendario
      const fechaComprobada = new Date(`${fecha_prevista}T00:00:00Z`);

      if (
        Number.isNaN(fechaComprobada.getTime()) ||
        fechaComprobada.toISOString().slice(0, 10) !== fecha_prevista
      ) {
        return res.status(400).json({
          mensaje: 'La fecha prevista no es válida.'
        });
      }

      // Obtener el usuario autenticado desde el token
      const usuarioId = req.usuario.id;

      // Comprobar que la experiencia existe y que el usuario puede verla
      const resultadoExperiencia = await pool.query(
        `SELECT id
         FROM public.experiencias
         WHERE id = $1
           AND (
             visibilidad = 'publica'
             OR usuario_id = $2
           )`,
        [experienciaId, usuarioId]
      );

      if (resultadoExperiencia.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe o no tienes permiso para planificarla.'
        });
      }

      // Registrar la experiencia planificada con su fecha prevista
      const resultado = await pool.query(
        `INSERT INTO public.experiencias_planificadas
          (usuario_id, experiencia_id, fecha_prevista)
         VALUES ($1, $2, $3)
         ON CONFLICT (usuario_id, experiencia_id) DO NOTHING
         RETURNING *`,
        [usuarioId, experienciaId, fecha_prevista]
      );

      // Comprobar si ya estaba planificada
      if (resultado.rowCount === 0) {
        return res.status(409).json({
          mensaje: 'Ya tienes esta experiencia planificada.'
        });
      }

      return res.status(201).json({
        mensaje: 'Experiencia planificada correctamente.',
        planificacion: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al planificar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido planificar la experiencia.'
      });
    }
  }
);


// Subir una imagen asociada a una experiencia
app.post(
  '/api/experiencias/:id/fotos',
  verificarToken,
  verificarPropietario,
  subirImagen.single('imagen'),
  async (req, res) => {

    try {

      // Comprobar que se ha enviado una imagen
      if (!req.file) {
        return res.status(400).json({
          mensaje: 'Debes seleccionar una imagen.'
        });
      }

      // Comprobar si la experiencia ya tiene una foto
      const resultadoFotos = await pool.query(
        `SELECT COUNT(*) AS total
         FROM public.fotos
         WHERE experiencia_id = $1`,
        [req.params.id]
      );

      // La primera imagen será la portada
      const esPortada = Number(resultadoFotos.rows[0].total) === 0;

      // Construir la ruta de acceso a la imagen
      const urlImagen = `/uploads/${req.file.filename}`;

      // Guardar los datos de la imagen en PostgreSQL
      const resultado = await pool.query(
        `INSERT INTO public.fotos
          (experiencia_id, url, descripcion, es_portada)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          req.params.id,
          urlImagen,
          req.body.descripcion || null,
          esPortada
        ]
      );

      return res.status(201).json({
        mensaje: 'Imagen subida correctamente.',
        foto: resultado.rows[0]
      });

    } catch (error) {

      console.error('Error al subir la imagen:', error);

      return res.status(500).json({
        mensaje: 'No se ha podido guardar la imagen.'
      });

    }

  }
);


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


/*
// Iniciar una experiencia (requiere autenticación y ser propietario)
app.post(
  '/api/experiencias/:id/iniciar',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      // Obtener el identificador de la experiencia desde la URL.
      const experienciaId = Number(req.params.id);

      // Comprobar que el identificador es válido.
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar el estado actual de la experiencia.
      const consulta = await pool.query(
        `SELECT id, estado
         FROM experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      const estadoActual = consulta.rows[0].estado;

      // No permitir iniciar una experiencia que ya está en curso.
      if (estadoActual === 'en_curso') {
        return res.status(409).json({
          mensaje: 'Esta experiencia ya está en curso.'
        });
      }

      // No permitir volver a iniciar una experiencia finalizada.
      if (estadoActual === 'realizada') {
        return res.status(400).json({
          mensaje: 'Esta experiencia ya ha sido realizada.'
        });
      }

      // Solo se pueden iniciar experiencias guardadas o planificadas.
      if (!['guardada', 'planificada'].includes(estadoActual)) {
        return res.status(400).json({
          mensaje: 'El estado actual de la experiencia no permite iniciarla.'
        });
      }

      // Iniciar la experiencia y preparar el contador.
      const resultado = await pool.query(
        `UPDATE experiencias
         SET estado = 'en_curso',
             fecha_inicio = CURRENT_TIMESTAMP,
             fecha_reanudacion = CURRENT_TIMESTAMP,
             fecha_fin = NULL,
             fecha_pausa = NULL,
             tiempo_acumulado_segundos = 0
         WHERE id = $1
         RETURNING *`,
        [experienciaId]
      );

      // Devolver la experiencia iniciada.
      return res.status(200).json({
        mensaje: 'La experiencia se ha iniciado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al iniciar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido iniciar la experiencia.'
      });
    }
  }
);*/

// Iniciar una experiencia propia o crear una copia de una experiencia pública ajena
app.post(
  '/api/experiencias/:id/iniciar',
  verificarToken,
  async (req, res) => {
    const cliente = await pool.connect();

    try {
      const experienciaId = Number(req.params.id);
      const usuarioId = req.usuario.id;

      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      await cliente.query('BEGIN');

      // Obtener la experiencia original.
      const consulta = await cliente.query(
        `SELECT *
         FROM public.experiencias
         WHERE id = $1
         FOR UPDATE`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        await cliente.query('ROLLBACK');
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      const experiencia = consulta.rows[0];
      let experienciaPropiaId = experienciaId;

      // Si pertenece a otro usuario, crear una copia propia.
      if (experiencia.usuario_id !== usuarioId) {

        if (experiencia.visibilidad !== 'publica') {
          await cliente.query('ROLLBACK');
          return res.status(404).json({
            mensaje: 'La experiencia no está disponible.'
          });
        }

        // Evitar iniciar una experiencia que ya se ha realizado.
        if (experiencia.estado === 'realizada') {
          await cliente.query('ROLLBACK');
          return res.status(400).json({
            mensaje: 'Esta experiencia ya ha sido realizada por su autor.'
          });
        }

        // Crear la copia vinculada a la experiencia original.
        const copia = await cliente.query(
          `INSERT INTO public.experiencias (
            usuario_id,
            titulo,
            descripcion,
            ubicacion,
            latitud,
            longitud,
            estado,
            fecha_experiencia,
            fecha_creacion,
            categoria,
            visibilidad,
            fecha_inicio,
            fecha_fin,
            tiempo_acumulado_segundos,
            fecha_reanudacion,
            fecha_pausa,
            experiencia_origen_id,
            dificultad,
            distancia
          )
          VALUES (
            $1, $2, $3, $4, $5, $6,
            'en_curso',
            $7,
            CURRENT_TIMESTAMP,
            $8,
            'privada',
            CURRENT_TIMESTAMP,
            NULL,
            0,
            CURRENT_TIMESTAMP,
            NULL,
            $9,
            NULL,
            NULL
          )
          RETURNING *`,
          [
            usuarioId,
            experiencia.titulo,
            experiencia.descripcion,
            experiencia.ubicacion,
            experiencia.latitud,
            experiencia.longitud,
            experiencia.fecha_experiencia,
            experiencia.categoria,
            experiencia.id
          ]
        );

        experienciaPropiaId = copia.rows[0].id;

        // Copiar las fotografías de la experiencia original.
        await cliente.query(
          `INSERT INTO public.fotos (
            experiencia_id,
            url,
            descripcion,
            fecha_creacion,
            es_portada
          )
          SELECT
            $1,
            url,
            descripcion,
            fecha_creacion,
            es_portada
          FROM public.fotos
          WHERE experiencia_id = $2`,
          [experienciaPropiaId, experiencia.id]
        );

      } else {
        // Si es propia, mantener las comprobaciones actuales.
        if (experiencia.estado === 'en_curso') {
          await cliente.query('ROLLBACK');
          return res.status(409).json({
            mensaje: 'Esta experiencia ya está en curso.'
          });
        }

        if (experiencia.estado === 'realizada') {
          await cliente.query('ROLLBACK');
          return res.status(400).json({
            mensaje: 'Esta experiencia ya ha sido realizada.'
          });
        }

        if (!['guardada', 'planificada'].includes(experiencia.estado)) {
          await cliente.query('ROLLBACK');
          return res.status(400).json({
            mensaje: 'El estado actual de la experiencia no permite iniciarla.'
          });
        }

        await cliente.query(
          `UPDATE public.experiencias
           SET estado = 'en_curso',
               fecha_inicio = CURRENT_TIMESTAMP,
               fecha_reanudacion = CURRENT_TIMESTAMP,
               fecha_fin = NULL,
               fecha_pausa = NULL,
               tiempo_acumulado_segundos = 0
           WHERE id = $1`,
          [experienciaPropiaId]
        );
      }

      await cliente.query('COMMIT');

      // Devolver el identificador de la experiencia que se debe seguir.
      const resultado = await pool.query(
        `SELECT *
         FROM public.experiencias
         WHERE id = $1`,
        [experienciaPropiaId]
      );

      return res.status(200).json({
        mensaje: 'La experiencia se ha iniciado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      await cliente.query('ROLLBACK');

      console.error('Error al iniciar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido iniciar la experiencia.'
      });

    } finally {
      cliente.release();
    }
  }
);


 // Pausar una experiencia (requiere autenticación y ser propietario)
app.post(
  '/api/experiencias/:id/pausar',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);

      // Comprobar que el identificador es válido.
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar el estado actual.
      const consulta = await pool.query(
        `SELECT id, estado
         FROM experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      // Solo se puede pausar una experiencia en curso.
      if (consulta.rows[0].estado !== 'en_curso') {
        return res.status(400).json({
          mensaje: 'Solo se pueden pausar experiencias que estén en curso.'
        });
      }

      // Acumular el tiempo transcurrido y detener el contador.
      const resultado = await pool.query(
        `UPDATE experiencias
         SET tiempo_acumulado_segundos =
               tiempo_acumulado_segundos +
               GREATEST(
                 0,
                 FLOOR(EXTRACT(
                   EPOCH FROM (
                     CURRENT_TIMESTAMP -
                     COALESCE(fecha_reanudacion, fecha_inicio)
                   )
                 ))::INTEGER
               ),
             estado = 'pausada',
             fecha_pausa = CURRENT_TIMESTAMP,
             fecha_reanudacion = NULL
         WHERE id = $1
         RETURNING *`,
        [experienciaId]
      );

      return res.status(200).json({
        mensaje: 'La experiencia se ha pausado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al pausar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido pausar la experiencia.'
      });
    }
  }
);

 // Reanudar una experiencia (requiere autenticación y ser propietario)
app.post(
  '/api/experiencias/:id/reanudar',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);

      // Comprobar que el identificador es válido.
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar el estado actual.
      const consulta = await pool.query(
        `SELECT id, estado
         FROM experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      // Solo se puede reanudar una experiencia pausada.
      if (consulta.rows[0].estado !== 'pausada') {
        return res.status(400).json({
          mensaje: 'Solo se pueden reanudar experiencias que estén pausadas.'
        });
      }

      // Reactivar el contador sin perder el tiempo acumulado.
      const resultado = await pool.query(
        `UPDATE experiencias
         SET estado = 'en_curso',
             fecha_reanudacion = CURRENT_TIMESTAMP,
             fecha_pausa = NULL
         WHERE id = $1
         RETURNING *`,
        [experienciaId]
      );

      return res.status(200).json({
        mensaje: 'La experiencia se ha reanudado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al reanudar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido reanudar la experiencia.'
      });
    }
  }
);

/*// Finalizar una experiencia (requiere autenticación y ser propietario)
app.post(
  '/api/experiencias/:id/finalizar',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);

      // Comprobar que el identificador es válido.
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar el estado actual.
      const consulta = await pool.query(
        `SELECT id, estado
         FROM experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      const estadoActual = consulta.rows[0].estado;

      // Solo se pueden finalizar experiencias en curso o pausadas.
      if (!['en_curso', 'pausada'].includes(estadoActual)) {
        return res.status(400).json({
          mensaje: 'La experiencia debe estar en curso o pausada para finalizarla.'
        });
      }

      // Finalizar y guardar el tiempo acumulado.
      const resultado = await pool.query(
        `UPDATE experiencias
         SET tiempo_acumulado_segundos =
               tiempo_acumulado_segundos +
               CASE
                 WHEN estado = 'en_curso' THEN
                   GREATEST(
                     0,
                     FLOOR(EXTRACT(
                       EPOCH FROM (
                         CURRENT_TIMESTAMP -
                         COALESCE(fecha_reanudacion, fecha_inicio)
                       )
                     ))::INTEGER
                   )
                 ELSE 0
               END,
             estado = 'realizada',
             fecha_fin = CURRENT_TIMESTAMP,
             fecha_reanudacion = NULL
         WHERE id = $1
         RETURNING *`,
        [experienciaId]
      );

      return res.status(200).json({
        mensaje: 'La experiencia se ha finalizado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al finalizar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido finalizar la experiencia.'
      });
    }
  }
);*/
// Finalizar una experiencia y guardar su distancia recorrida
app.post(
  '/api/experiencias/:id/finalizar',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);

      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Recuperar y validar la dificultad seleccionada
      const dificultad = req.body.dificultad;
      const dificultadesPermitidas = ['fácil', 'moderada', 'difícil'];

      if (!dificultadesPermitidas.includes(dificultad)) {
        return res.status(400).json({
            mensaje: 'La dificultad seleccionada no es válida.'
        });
      }

      const consulta = await pool.query(
        `SELECT id, estado
         FROM public.experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      const estadoActual = consulta.rows[0].estado;

      if (!['en_curso', 'pausada'].includes(estadoActual)) {
        return res.status(400).json({
          mensaje: 'La experiencia debe estar en curso o pausada para finalizarla.'
        });
      }

      // Recuperar los puntos GPS de esta realización
      const consultaGPS = await pool.query(
        `SELECT latitud, longitud
         FROM public.registros_experiencia
         WHERE experiencia_id = $1
           AND tipo = 'gps'
         ORDER BY fecha_registro ASC`,
        [experienciaId]
      );

      const puntos = consultaGPS.rows
        .map(punto => ({
          latitud: Number(punto.latitud),
          longitud: Number(punto.longitud)
        }))
        .filter(punto =>
          Number.isFinite(punto.latitud) &&
          Number.isFinite(punto.longitud)
        );

      // Calcular la distancia entre dos coordenadas mediante Haversine
      const calcularDistancia = (punto1, punto2) => {
        const radioTierra = 6371.0088;

        const gradosARadianes = grados =>
          grados * Math.PI / 180;

        const diferenciaLatitud = gradosARadianes(
          punto2.latitud - punto1.latitud
        );

        const diferenciaLongitud = gradosARadianes(
          punto2.longitud - punto1.longitud
        );

        const a =
          Math.sin(diferenciaLatitud / 2) ** 2 +
          Math.cos(gradosARadianes(punto1.latitud)) *
          Math.cos(gradosARadianes(punto2.latitud)) *
          Math.sin(diferenciaLongitud / 2) ** 2;

        const c = 2 * Math.atan2(
          Math.sqrt(a),
          Math.sqrt(1 - a)
        );

        return radioTierra * c;
      };

      // Sumar las distancias entre posiciones GPS consecutivas
      let distanciaTotal = 0;

      if (puntos.length >= 2) {
        for (let i = 1; i < puntos.length; i++) {
          distanciaTotal += calcularDistancia(
            puntos[i - 1],
            puntos[i]
          );
        }
      }

      const distanciaFinal =
        puntos.length >= 2
          ? Number(distanciaTotal.toFixed(2))
          : null;

      // Finalizar la experiencia y guardar duración y distancia
      const resultado = await pool.query(
        `UPDATE public.experiencias
         SET tiempo_acumulado_segundos =
               tiempo_acumulado_segundos +
               CASE
                 WHEN estado = 'en_curso' THEN
                   GREATEST(
                     0,
                     FLOOR(EXTRACT(
                       EPOCH FROM (
                         CURRENT_TIMESTAMP -
                         COALESCE(fecha_reanudacion, fecha_inicio)
                       )
                     ))::INTEGER
                   )
                 ELSE 0
               END,
             distancia = $2,
             dificultad = $3,
             estado = 'realizada',
             fecha_fin = CURRENT_TIMESTAMP,
             fecha_experiencia = CURRENT_TIMESTAMP,
             fecha_reanudacion = NULL
         WHERE id = $1
         RETURNING *`,
        [experienciaId, distanciaFinal, dificultad]
      );

      return res.status(200).json({
        mensaje: 'La experiencia se ha finalizado correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al finalizar experiencia:', error);

      return res.status(500).json({
        mensaje: 'No se ha podido finalizar la experiencia.'
      });
    }
  }
);


// Añadir una nota durante una experiencia, lo cual requiere autenticación y ser propietario de la experiencia.
app.post(
  '/api/experiencias/:id/notas',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);
      const { contenido } = req.body;

      // Comprobar que el identificador es válido.
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar que la nota contiene texto.
      if (
        typeof contenido !== 'string' ||
        contenido.trim().length === 0
      ) {
        return res.status(400).json({
          mensaje: 'La nota no puede estar vacía.'
        });
      }

      // Limitar la longitud de la nota.
      if (contenido.trim().length > 5000) {
        return res.status(400).json({
          mensaje: 'La nota no puede superar los 5000 caracteres.'
        });
      }

      // Comprobar que la experiencia existe y está en curso.
      const consulta = await pool.query(
        `SELECT id, estado
         FROM experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      if (consulta.rows[0].estado !== 'en_curso') {
        return res.status(400).json({
          mensaje: 'Solo puedes añadir notas a una experiencia en curso.'
        });
      }

      // Guardar la nota en la tabla de registros.
      const resultado = await pool.query(
        `INSERT INTO registros_experiencia
          (experiencia_id, tipo, contenido)
         VALUES ($1, 'nota', $2)
         RETURNING *`,
        [experienciaId, contenido.trim()]
      );

      return res.status(201).json({
        mensaje: 'La nota se ha guardado correctamente.',
        nota: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al guardar la nota:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido guardar la nota.'
      });
    }
  }
);
// Obtener las notas de una experiencia
app.get('/api/experiencias/:id/notas', verificarToken, verificarPropietario, async (req, res) => {

  try {

    const experienciaId = Number(req.params.id);

    // Comprobar que el identificador es válido
    if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
      return res.status(400).json({
        mensaje: 'El identificador de la experiencia no es válido.'
      });
    }

    // Recuperar las notas de la experiencia, de más reciente a más antigua
    const resultado = await pool.query(
      `SELECT id, experiencia_id, tipo, contenido, fecha_registro
       FROM public.registros_experiencia
       WHERE experiencia_id = $1
       AND tipo = 'nota'
       ORDER BY fecha_registro DESC`,
      [experienciaId]
    );

    return res.status(200).json({
      total: resultado.rows.length,
      notas: resultado.rows
    });

  } catch (error) {

    console.error('Error al obtener las notas:', error);

    return res.status(500).json({
      mensaje: 'Error al recuperar las notas de la experiencia.'
    });

  }

});


// Registrar una posición GPS durante una experiencia
app.post(
  '/api/experiencias/:id/gps',
  verificarToken,
  verificarPropietario,
  async (req, res) => {

    try {

      const experienciaId = Number(req.params.id);
      const { latitud, longitud } = req.body;

      // Comprobar que el identificador es válido
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Comprobar que las coordenadas son números válidos
      if (
        typeof latitud !== 'number' ||
        typeof longitud !== 'number' ||
        !Number.isFinite(latitud) ||
        !Number.isFinite(longitud)
      ) {
        return res.status(400).json({
          mensaje: 'Las coordenadas GPS no son válidas.'
        });
      }

      // Comprobar que las coordenadas están dentro de sus rangos posibles
      if (
        latitud < -90 || latitud > 90 ||
        longitud < -180 || longitud > 180
      ) {
        return res.status(400).json({
          mensaje: 'Las coordenadas GPS están fuera de rango.'
        });
      }

      // Comprobar que la experiencia existe y está en curso
      const consulta = await pool.query(
        `SELECT id, estado
         FROM public.experiencias
         WHERE id = $1`,
        [experienciaId]
      );

      if (consulta.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe.'
        });
      }

      if (consulta.rows[0].estado !== 'en_curso') {
        return res.status(400).json({
          mensaje: 'Solo puedes registrar posiciones GPS en una experiencia en curso.'
        });
      }

      // Guardar la posición GPS en la tabla de registros
      const resultado = await pool.query(
        `INSERT INTO public.registros_experiencia
          (experiencia_id, tipo, latitud, longitud)
         VALUES ($1, 'gps', $2, $3)
         RETURNING *`,
        [experienciaId, latitud, longitud]
      );

      // Guardar la primera posición GPS como punto de partida de la experiencia.
      // Las siguientes posiciones no modificarán las coordenadas iniciales.
      await pool.query(
        `UPDATE public.experiencias
         SET latitud = $2,
             longitud = $3
         WHERE id = $1
           AND latitud IS NULL
           AND longitud IS NULL`,
        [experienciaId, latitud, longitud]
      );

      return res.status(201).json({
        mensaje: 'La posición GPS se ha guardado correctamente.',
        punto: resultado.rows[0]
      });

    } catch (error) {

      console.error('Error al guardar la posición GPS:', error);

      return res.status(500).json({
        mensaje: 'No se ha podido guardar la posición GPS.'
      });

    }

  }
);
// Obtener todas las posiciones GPS de una experiencia
app.get(
  '/api/experiencias/:id/gps',
  verificarToken,
  verificarPropietario,
  async (req, res) => {
    try {
      const experienciaId = Number(req.params.id);

      // Comprobar que el identificador sea válido
      if (!Number.isInteger(experienciaId) || experienciaId <= 0) {
        return res.status(400).json({
          mensaje: 'El identificador de la experiencia no es válido.'
        });
      }

      // Recuperar las posiciones GPS ordenadas cronológicamente
      const resultado = await pool.query(
        `SELECT
          id,
          experiencia_id,
          tipo,
          latitud,
          longitud,
          fecha_registro
         FROM public.registros_experiencia
         WHERE experiencia_id = $1
           AND tipo = 'gps'
         ORDER BY fecha_registro ASC`,
        [experienciaId]
      );

      return res.status(200).json({
        total: resultado.rowCount,
        puntos: resultado.rows
      });

    } catch (error) {
      console.error('Error al obtener las posiciones GPS:', error);

      return res.status(500).json({
        mensaje: 'No se han podido recuperar las posiciones GPS.'
      });
    }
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
        fecha_experiencia,
        categoria,
        visibilidad
      } = req.body;

      // Comprobar que el título está presente y es válido.
      if (typeof titulo !== 'string' || !titulo.trim()) {
        return res.status(400).json({
          mensaje: 'El título de la experiencia es obligatorio.'
        });
      }

      // Comprobar que la visibilidad es válida.
      if (
        visibilidad !== undefined &&
        !['publica', 'privada'].includes(visibilidad)
      ) {
        return res.status(400).json({
          mensaje: 'La visibilidad debe ser pública o privada.'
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
             fecha_experiencia = $7,
             categoria = $8,
             visibilidad = $9
         WHERE id = $10
         RETURNING *`,
        [
          titulo.trim(),
          descripcion || null,
          ubicacion || null,
          latitud ?? null,
          longitud ?? null,
          estado || 'guardada',
          fecha_experiencia || null,
          categoria || null,
          visibilidad || 'privada',
          Number(req.params.id)
        ]
      );

      // Devolver la experiencia modificada.
      return res.status(200).json({
        mensaje: 'Experiencia modificada correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al modificar experiencia:', error.message);

      return res.status(500).json({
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

      // Obtener las fotografías asociadas antes de eliminar la experiencia.
      const resultadoFotos = await pool.query(
        `SELECT url
         FROM fotos
         WHERE experiencia_id = $1`,
        [experienciaId]
      );

      // Eliminar la experiencia de PostgreSQL.
      // Las fotografías y las relaciones asociadas se eliminan en cascada.
      const resultado = await pool.query(
        `DELETE FROM experiencias
         WHERE id = $1
         RETURNING id, titulo`,
        [experienciaId]
      );

      // Comprobar que realmente se ha eliminado.
      if (resultado.rowCount === 0) {
        return res.status(404).json({
          mensaje: 'La experiencia no existe o ya ha sido eliminada.'
        });
      }

      // Eliminar también los archivos físicos de las fotografías.
      const fs = require('fs').promises;

      for (const foto of resultadoFotos.rows) {
        // Solo eliminamos archivos que estén dentro de /uploads/.
        if (typeof foto.url === 'string' && foto.url.startsWith('/uploads/')) {
          const nombreArchivo = path.basename(foto.url);
          const rutaArchivo = path.join(__dirname, 'uploads', nombreArchivo);

          try {
            await fs.unlink(rutaArchivo);
          } catch (errorArchivo) {
            // Si el archivo ya no existe, no es necesario hacer nada.
            if (errorArchivo.code !== 'ENOENT') {
              console.error(
                'No se ha podido eliminar una fotografía:',
                errorArchivo.message
              );
            }
          }
        }
      }

      // Devolver una respuesta indicando que se ha eliminado.
      return res.status(200).json({
        mensaje: 'Experiencia eliminada correctamente.',
        experiencia: resultado.rows[0]
      });

    } catch (error) {
      console.error('Error al eliminar experiencia:', error.message);

      return res.status(500).json({
        mensaje: 'No se ha podido eliminar la experiencia.'
      });
    }
  }
);



// ============================================
// PERFIL DE USUARIO
// ============================================

// Obtener los datos del perfil del usuario autenticado
app.get('/api/usuarios/perfil', verificarToken, async (req, res) => {
  try {
    const resultado = await pool.query(
      `SELECT id, nombre, email, rol, fecha_creacion
       FROM usuarios
       WHERE id = $1`,
      [req.usuario.id]
    );

    // Comprobar que el usuario existe
    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: 'No se ha encontrado el usuario.'
      });
    }

    // Devolver los datos públicos del perfil
    return res.status(200).json({
      usuario: resultado.rows[0]
    });

  } catch (error) {
    console.error('Error al obtener el perfil:', error.message);

    return res.status(500).json({
      mensaje: 'No se ha podido obtener el perfil.'
    });
  }
});
// ============================================
// ACTUALIZAR PERFIL DE USUARIO
// ============================================

app.put('/api/usuarios/perfil', verificarToken, async (req, res) => {
  try {
    const { nombre, email } = req.body;

    // Comprobar que los campos obligatorios están presentes
    if (!nombre || !email) {
      return res.status(400).json({
        mensaje: 'El nombre y el correo electrónico son obligatorios.'
      });
    }

    // Limpiar los valores recibidos
    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim().toLowerCase();

    // Validar el nombre
    if (nombreLimpio.length === 0 || nombreLimpio.length > 100) {
      return res.status(400).json({
        mensaje: 'El nombre debe tener entre 1 y 100 caracteres.'
      });
    }

    // Validar el formato básico del correo electrónico
    const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatoEmail.test(emailLimpio) || emailLimpio.length > 255) {
      return res.status(400).json({
        mensaje: 'Introduce un correo electrónico válido.'
      });
    }

    // Actualizar únicamente los datos del usuario autenticado
    const resultado = await pool.query(
      `UPDATE usuarios
       SET nombre = $1, email = $2
       WHERE id = $3
       RETURNING id, nombre, email, rol, fecha_creacion`,
      [nombreLimpio, emailLimpio, req.usuario.id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({
        mensaje: 'No se ha encontrado el usuario.'
      });
    }

    return res.status(200).json({
      mensaje: 'Perfil actualizado correctamente.',
      usuario: resultado.rows[0]
    });

  } catch (error) {
    // Comprobar si el correo ya pertenece a otro usuario
    if (error.code === '23505') {
      return res.status(409).json({
        mensaje: 'Este correo electrónico ya está registrado.'
      });
    }

    console.error('Error al actualizar el perfil:', error.message);

    return res.status(500).json({
      mensaje: 'No se ha podido actualizar el perfil.'
    });
  }
});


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
