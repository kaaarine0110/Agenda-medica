const express = require('express');
const router = express.Router();
const pool = require('../db');

// Especialidades
router.get('/especialidades', async (req, res) => {
    try {
        const [results] = await pool.execute('SELECT * FROM especialidades');
        res.json(results);
    } catch (err) {
        console.error(err.stack);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});

// Médicos por especialidade
router.get('/medicos/:especialidadeId', async (req, res) => {
    const { especialidadeId } = req.params;
    try {
        const [results] = await pool.execute('SELECT * FROM medicos WHERE especialidade_id = ?', [especialidadeId]);
        res.json(results);
    } catch (err) {
        console.error(err.stack);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});

// Horários disponíveis
router.get('/horarios-disponiveis', async (req, res) => {
    const { medico_id, dia_semana } = req.query;
    if (!medico_id || !dia_semana)
        return res.status(400).json({ success: false, message: 'Médico e dia são obrigatórios.' });

    try {
        const [horarios] = await pool.execute(
            'SELECT * FROM horarios_disponiveis WHERE medico_id = ? AND dia_semana = ?',
            [medico_id, dia_semana]
        );

        const [agendados] = await pool.execute(
            'SELECT hora_inicio FROM consultas WHERE medico_id = ? AND dia_semana = ?',
            [medico_id, dia_semana]
        );

        const horariosLivres = horarios.filter(h => !agendados.some(a => a.hora_inicio === h.hora_inicio));
        res.json(horariosLivres);

    } catch (err) {
        console.error(err.stack);
        res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
});

// Agendar consulta
router.post('/agendar', async (req, res) => {
    const { paciente_id, medico_id, dia_semana, hora_inicio, hora_fim } = req.body;
    if (!paciente_id || !medico_id || !dia_semana || !hora_inicio || !hora_fim)
        return res.status(400).json({ success: false, message: 'Todos os campos são obrigatórios.' });

    try {
        const [existe] = await pool.execute(
            'SELECT * FROM consultas WHERE medico_id = ? AND dia_semana = ? AND hora_inicio = ?',
            [medico_id, dia_semana, hora_inicio]
        );

        if (existe.length > 0) return res.status(400).json({ success: false, message: 'Horário já agendado.' });

        await pool.execute(
            'INSERT INTO consultas (paciente_id, medico_id, dia_semana, hora_inicio, hora_fim) VALUES (?, ?, ?, ?, ?)',
            [paciente_id, medico_id, dia_semana, hora_inicio, hora_fim]
        );

        res.json({ success: true, message: 'Consulta agendada com sucesso!' });
    } catch (err) {
        console.error(err.stack);
        res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
});

module.exports = router;
