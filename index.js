const express = require('express');
require('dotenv').config();

const { testConnection } = require('./config/database');
const bukuRoutes = require('./routes/buku');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware untuk membaca body request berformat JSON
app.use(express.json());

// Endpoint root untuk informasi API
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'REST API Sistem Data Buku Perpustakaan aktif',
    endpoints: {
      getAll: 'GET /api/buku',
      getById: 'GET /api/buku/:id',
      create: 'POST /api/buku',
      update: 'PUT /api/buku/:id',
      delete: 'DELETE /api/buku/:id',
    },
  });
});

// Routing utama untuk resource buku
app.use('/api/buku', bukuRoutes);

// Handler jika endpoint tidak ditemukan (404)
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      status: 'error',
      message: 'Format JSON pada body request tidak valid.',
    });
  }

  console.error('Terjadi kesalahan server:', err.message);
  res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan pada server.',
    detail: err.message,
  });
});

app.listen(PORT, async () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  await testConnection();
});
