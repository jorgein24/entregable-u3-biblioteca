const express = require('express');
const router = express.Router();

/**
 * @swagger
 * /books:
 *   get:
 *     summary: Obtiene la lista de todos los libros
 *     responses:
 *       200:
 *         description: Lista de libros obtenida con éxito
 */
router.get('/', (req, res) => {
    const db = req.app.locals.db;
    db.all("SELECT * FROM books", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

/**
 * @swagger
 * /books:
 *   post:
 *     summary: Registra un nuevo libro en la biblioteca
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               author:
 *                 type: string
 *               year:
 *                 type: integer
 *               available:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Libro creado correctamente
 *       400:
 *         description: Faltan campos obligatorios
 */
router.post('/', (req, res) => {
    const { title, author, year, available } = req.body;
    if (!title || !author || !year) {
        return res.status(400).json({ error: 'Título, autor y año son obligatorios.' });
    }

    const db = req.app.locals.db;
    const query = `INSERT INTO books (title, author, year, available) VALUES (?, ?, ?, ?)`;
    db.run(query, [title, author, year, available ?? 1], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, author, year, available: available ?? 1 });
    });
});

/**
 * @swagger
 * /books/{id}:
 *   put:
 *     summary: Actualiza la información de un libro
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Libro actualizado con éxito
 *       404:
 *         description: Libro no encontrado
 */
router.put('/:id', (req, res) => {
    const { title, author, year, available } = req.body;
    const { id } = req.params;

    if (!title || !author || !year) {
        return res.status(400).json({ error: 'Faltan datos requeridos para la actualización.' });
    }

    const db = req.app.locals.db;
    const query = `UPDATE books SET title = ?, author = ?, year = ?, available = ? WHERE id = ?`;
    db.run(query, [title, author, year, available, id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Libro no encontrado.' });
        res.json({ message: 'Libro actualizado correctamente', id, title, author, year, available });
    });
});

/**
 * @swagger
 * /books/{id}:
 *   delete:
 *     summary: Elimina un libro del sistema
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Libro eliminado
 *       404:
 *         description: Libro no encontrado
 */
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const db = req.app.locals.db;
    
    db.run(`DELETE FROM books WHERE id = ?`, id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Libro no encontrado.' });
        res.json({ message: 'Libro eliminado correctamente', id });
    });
});

module.exports = router;