const express = require('express');
const router = express.Router();
const db = require('../db');

// ---------------- LOGIN PACIENTE ----------------
router.post('/login', (req, res) => {
  const { cpf } = req.body;

  db.query(
    'SELECT * FROM pacientes WHERE cpf = ?',
    [cpf],
    (err, results) => {
      if (err) return res.status(500).json({ mensagem: 'Erro no servidor' });
      if (results.length > 0) {
        res.json({ mensagem: 'Login do paciente realizado com sucesso!' });
      } else {
        res.status(401).json({ mensagem: 'CPF não encontrado.' });
      }
    }
  );
});

// ---------------- LISTAR HORÁRIOS DISPONÍVEIS ----------------
router.get('/horarios', (req, res) => {
  const { medico_id, data } = req.query;

  if (!medico_id || !data) {
    return res.status(400).json({ mensagem: 'Informe médico e data.' });
  }

  // Traduz os dias da semana do inglês (MySQL) para português (banco)
  const diasSemana = {
    Sunday: 'Domingo',
    Monday: 'Segunda',
    Tuesday: 'Terça',
    Wednesday: 'Quarta',
    Thursday: 'Quinta',
    Friday: 'Sexta',
    Saturday: 'Sábado'
  };

  const queryDia = `SELECT DAYNAME(?) AS dia;`;

  db.query(queryDia, [data], (err, result) => {
    if (err) {
      console.error('Erro ao obter dia da semana:', err);
      return res.status(500).json({ mensagem: 'Erro no servidor.' });
    }

    const diaIngles = result[0].dia;
    const diaPortugues = diasSemana[diaIngles];

    if (!diaPortugues) {
      return res.status(400).json({ mensagem: 'Dia inválido.' });
    }

    const queryHorarios = `
      SELECT h.id, h.hora_inicio, h.hora_fim
      FROM horarios h
      WHERE h.medico_id = ?
        AND h.dia_semana = ?
        AND h.ocupado = FALSE
    `;

    db.query(queryHorarios, [medico_id, diaPortugues], (err2, results) => {
      if (err2) {
        console.error('Erro ao buscar horários:', err2);
        return res.status(500).json({ mensagem: 'Erro no servidor.' });
      }
      res.json(results);
    });
  });
});

module.exports = router;
