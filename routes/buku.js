const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

/**
 * Mengubah parameter ID menjadi bilangan bulat positif, atau null jika tidak valid.
 */
function parseBookId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

/**
 * Memvalidasi payload JSON untuk request POST dan PUT data buku.
 */
function validateBookPayload(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, message: 'Body request harus berupa JSON yang valid.' };
  }

  const requiredTextFields = [
    { key: 'judul', label: 'judul', max: 150 },
    { key: 'penulis', label: 'penulis', max: 100 },
    { key: 'penerbit', label: 'penerbit', max: 100 },
    { key: 'kategori', label: 'kategori', max: 50 },
  ];

  const cleaned = {};

  for (const field of requiredTextFields) {
    const value = body[field.key];
    if (typeof value !== 'string' || value.trim() === '') {
      return { valid: false, message: `Field "${field.label}" wajib diisi dan berupa teks.` };
    }
    const trimmed = value.trim();
    if (trimmed.length > field.max) {
      return {
        valid: false,
        message: `Field "${field.label}" maksimal ${field.max} karakter.`,
      };
    }
    cleaned[field.key] = trimmed;
  }

  const tahun = Number(body.tahun_terbit);
  if (!Number.isInteger(tahun) || tahun < 1901 || tahun > 2155) {
    return {
      valid: false,
      message: 'Field "tahun_terbit" wajib berupa tahun valid (1901 - 2155).',
    };
  }
  cleaned.tahun_terbit = tahun;

  const stok = Number(body.stok);
  if (!Number.isInteger(stok) || stok < 0) {
    return {
      valid: false,
      message: 'Field "stok" wajib berupa bilangan bulat >= 0.',
    };
  }
  cleaned.stok = stok;

  return { valid: true, data: cleaned };
}

// GET /api/buku - Menampilkan seluruh data buku
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM buku ORDER BY id_buku ASC');
    res.status(200).json({
      status: 'success',
      message: 'Berhasil mengambil seluruh data buku',
      total: rows.length,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/buku/:id - Menampilkan data buku berdasarkan ID
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseBookId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter ID buku tidak valid.',
      });
    }

    const [rows] = await pool.query('SELECT * FROM buku WHERE id_buku = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Buku dengan id_buku ${id} tidak ditemukan.`,
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Berhasil mengambil data buku',
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/buku - Menambahkan data buku baru
router.post('/', async (req, res, next) => {
  try {
    const validation = validateBookPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        status: 'error',
        message: validation.message,
      });
    }

    const { judul, penulis, penerbit, tahun_terbit, kategori, stok } = validation.data;
    const [result] = await pool.query(
      'INSERT INTO buku (judul, penulis, penerbit, tahun_terbit, kategori, stok) VALUES (?, ?, ?, ?, ?, ?)',
      [judul, penulis, penerbit, tahun_terbit, kategori, stok]
    );

    const [createdRows] = await pool.query('SELECT * FROM buku WHERE id_buku = ?', [
      result.insertId,
    ]);

    res.status(201).json({
      status: 'success',
      message: 'Data buku berhasil ditambahkan',
      data: createdRows[0],
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/buku/:id - Memperbarui data buku berdasarkan ID
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseBookId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter ID buku tidak valid.',
      });
    }

    const [existingRows] = await pool.query('SELECT * FROM buku WHERE id_buku = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Buku dengan id_buku ${id} tidak ditemukan.`,
      });
    }

    const validation = validateBookPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        status: 'error',
        message: validation.message,
      });
    }

    const { judul, penulis, penerbit, tahun_terbit, kategori, stok } = validation.data;
    await pool.query(
      'UPDATE buku SET judul = ?, penulis = ?, penerbit = ?, tahun_terbit = ?, kategori = ?, stok = ? WHERE id_buku = ?',
      [judul, penulis, penerbit, tahun_terbit, kategori, stok, id]
    );

    const [updatedRows] = await pool.query('SELECT * FROM buku WHERE id_buku = ?', [id]);

    res.status(200).json({
      status: 'success',
      message: 'Data buku berhasil diperbarui',
      data: updatedRows[0],
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/buku/:id - Menghapus data buku berdasarkan ID
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseBookId(req.params.id);
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: 'Parameter ID buku tidak valid.',
      });
    }

    const [existingRows] = await pool.query('SELECT * FROM buku WHERE id_buku = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: `Buku dengan id_buku ${id} tidak ditemukan.`,
      });
    }

    await pool.query('DELETE FROM buku WHERE id_buku = ?', [id]);

    res.status(200).json({
      status: 'success',
      message: 'Data buku berhasil dihapus',
      data: existingRows[0],
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
