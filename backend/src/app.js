const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const swaggerUi = require('swagger-ui-express');

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Error al conectar con SQLite', err.message);
    else console.log('Conectado a la base de datos SQLite (Biblioteca).');
});

db.run(`CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    year INTEGER NOT NULL,
    available INTEGER DEFAULT 1
)`);

app.locals.db = db;

app.get('/books', (req, res) => {
    db.all("SELECT * FROM books", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/books', (req, res) => {
    const { title, author, year, available } = req.body;
    if (!title || !author || !year) {
        return res.status(400).json({ error: 'Título, autor y año son obligatorios.' });
    }
    const query = `INSERT INTO books (title, author, year, available) VALUES (?, ?, ?, ?)`;
    db.run(query, [title, author, year, available ?? 1], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, author, year, available: available ?? 1 });
    });
});

app.put('/books/:id', (req, res) => {
    const { title, author, year, available } = req.body;
    const { id } = req.params;
    const query = `UPDATE books SET title = ?, author = ?, year = ?, available = ? WHERE id = ?`;
    db.run(query, [title, author, year, available, id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Libro no encontrado.' });
        res.json({ message: 'Libro actualizado correctamente', id });
    });
});

app.delete('/books/:id', (req, res) => {
    const { id } = req.params;
    db.run(`DELETE FROM books WHERE id = ?`, id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Libro no encontrado.' });
        res.json({ message: 'Libro eliminado correctamente', id });
    });
});

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'API Biblioteca',
        version: '1.0.0',
        description: 'API REST para gestión de biblioteca'
    },
    servers: [
        {
            url: 'http://localhost:5000'
        }
    ],
    paths: {
        '/books': {
            get: {
                summary: 'Obtiene todos los libros',
                responses: {
                    '200': {
                        description: 'Lista de libros obtenida con éxito'
                    }
                }
            },
            post: {
                summary: 'Crea un nuevo libro',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    title: { type: 'string' },
                                    author: { type: 'string' },
                                    year: { type: 'integer' },
                                    available: { type: 'integer' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    '201': { description: 'Libro creado correctamente' },
                    '400': { description: 'Faltan campos obligatorios' }
                }
            }
        },
        '/books/{id}': {
            put: {
                summary: 'Actualiza un libro por ID',
                parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        schema: { type: 'integer' }
                    }
                ],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    title: { type: 'string' },
                                    author: { type: 'string' },
                                    year: { type: 'integer' },
                                    available: { type: 'integer' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    '200': { description: 'Libro actualizado correctamente' },
                    '404': { description: 'Libro no encontrado' }
                }
            },
            delete: {
                summary: 'Elimina un libro por ID',
                parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        schema: { type: 'integer' }
                    }
                ],
                responses: {
                    '200': { description: 'Libro eliminado correctamente' },
                    '404': { description: 'Libro no encontrado' }
                }
            }
        }
    }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`Documentación Swagger en http://localhost:${PORT}/api-docs`);
});

module.exports = app;