const express = require('express');
const router = express.Router();
const db = require('../db');

router.post('/login', (req, res) => {
  const { email, senha } = req.body;

  db.query(
    'SELECT * FROM secretaria WHERE email = ? AND senha = ?',
    [email, senha],
    (err, results) => {
      if (err) return res.status(500).json({ mensagem: 'Erro no servidor' });
      if (results.length > 0) {
        res.json({ mensagem: 'Login da secretária realizado com sucesso!' });
      } else {
        res.status(401).json({ mensagem: 'Email ou senha incorretos.' });
      }
    }
  );
});

module.exports = router;
