const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
// **CORREÇÃO APLICADA AQUI:** Configuração de CORS mais completa para garantir DELETE
app.use(cors({
    origin: '*', 
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', 
    credentials: true
}));

app.use(express.json());
app.use(express.static('public')); // servir HTML/CSS/JS

// Configuração do banco de dados
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', // <<------ AJUSTE SUA SENHA AQUI
    database: 'sistema_consultas'
};

// =======================
// UTILS
// =======================

/**
 * Mapeia a data (YYYY-MM-DD) para o nome do dia da semana (segunda, terca, etc.).
 * Adiciona 'T00:00:00' para evitar que o fuso horário local altere o dia da semana.
 */
const mapDiaSemana = (dateString) => {
    // 1=segunda, 0=domingo.
    const date = new Date(dateString + 'T00:00:00'); 
    const dayIndex = date.getDay();
    const dia_semana_map = { 
        1: 'segunda', 2: 'terca', 3: 'quarta', 4: 'quinta', 
        5: 'sexta', 6: 'sabado', 0: 'domingo' 
    };
    return dia_semana_map[dayIndex];
};


// =======================
// LOGIN SECRETÁRIA
// =======================
app.post('/login-secretaria', async (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ success: false, message: 'Preencha todos os campos.' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute(
            'SELECT * FROM secretarias WHERE email = ?',
            [email]
        );

        if (rows.length === 0 || rows[0].senha !== senha) {
            await connection.end();
            return res.status(401).json({ success: false, message: 'Email ou senha incorretos.' });
        }

        await connection.end();
        res.json({ success: true, message: 'Login realizado com sucesso!', secretaria: rows[0] });
    } catch (error) {
        console.error('Erro no login da secretária:', error);
        res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
});

// =======================
// PACIENTES (CRUD)
// =======================

// Listar pacientes
app.get('/pacientes', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [results] = await connection.execute('SELECT * FROM pacientes ORDER BY id ASC');
        await connection.end();
        res.json(results);
    } catch (err) {
        console.error('Erro ao listar pacientes:', err);
        res.status(500).json({ error: 'Erro no servidor' });
    }
});

// Cadastrar paciente
app.post('/pacientes', async (req, res) => {
    const { nome_completo, cpf, email, telefone } = req.body;

    if (!nome_completo || !cpf || !email || !telefone) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [result] = await connection.execute(
            'INSERT INTO pacientes (nome_completo, cpf, email, telefone, data_cadastro) VALUES (?, ?, ?, ?, NOW())',
            [nome_completo, cpf, email, telefone]
        );
        await connection.end();
        res.json({ message: 'Paciente cadastrado com sucesso', id: result.insertId });
    } catch (err) {
        console.error('Erro ao cadastrar paciente:', err);
        res.status(500).json({ error: 'Erro no servidor' });
    }
});

// Editar paciente
app.put('/pacientes/:id', async (req, res) => {
    const { id } = req.params;
    const { nome_completo, cpf, email, telefone } = req.body;

    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute(
            'UPDATE pacientes SET nome_completo=?, cpf=?, email=?, telefone=? WHERE id=?',
            [nome_completo, cpf, email, telefone, id]
        );
        await connection.end();
        res.json({ message: 'Paciente atualizado com sucesso' });
    } catch (err) {
        console.error('Erro ao atualizar paciente:', err);
        res.status(500).json({ error: 'Erro no servidor' });
    }
});

// Excluir paciente
app.delete('/pacientes/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const connection = await mysql.createConnection(dbConfig);
        await connection.execute('DELETE FROM pacientes WHERE id=?', [id]);
        await connection.end();
        res.json({ message: 'Paciente excluído com sucesso' });
    } catch (err) {
        // Se houver erro, pode ser uma chave estrangeira, mas o frontend vai pegar a mensagem de erro.
        console.error('Erro ao excluir paciente:', err);
        res.status(500).json({ error: 'Erro no servidor' });
    }
});

// =======================
// LOGIN PACIENTE
// =======================
app.post('/paciente-login', async (req, res) => {
    const { cpf } = req.body;

    if (!cpf) {
        return res.status(400).json({ sucesso: false, mensagem: 'Informe o CPF.' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute('SELECT * FROM pacientes WHERE cpf = ?', [cpf]);
        await connection.end();

        if (rows.length === 0) {
            return res.json({ sucesso: false, mensagem: 'CPF não encontrado.' });
        }

        res.json({ sucesso: true, paciente: rows[0] });
    } catch (err) {
        console.error('Erro no login do paciente:', err);
        res.status(500).json({ sucesso: false, mensagem: 'Erro no servidor.' });
    }
});

// =======================
// ESPECIALIDADES
// =======================
app.get('/especialidades', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [results] = await connection.execute('SELECT * FROM especialidades ORDER BY id ASC');
        await connection.end();
        res.json(results);
    } catch (err) {
        console.error('Erro ao buscar especialidades:', err);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});

// =======================
// MÉDICOS
// =======================
app.get('/medicos/:especialidadeId', async (req, res) => {
    const { especialidadeId } = req.params;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute(
            'SELECT id, nome_completo FROM medicos WHERE especialidade_id = ? ORDER BY nome_completo ASC',
            [especialidadeId]
        );
        await connection.end();
        res.json(rows);
    } catch (err) {
        console.error('Erro ao buscar médicos:', err);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});


// =======================
// HORÁRIOS DISPONÍVEIS (NOVA ROTA COM CORREÇÃO PARA MÚLTIPLOS BLOCOS)
// =======================
app.get('/horarios-disponiveis/:medicoId/:dataConsulta', async (req, res) => {
    const { medicoId, dataConsulta } = req.params; // dataConsulta é 'YYYY-MM-DD'

    if (!medicoId || !dataConsulta) {
        return res.status(400).json({ success: false, message: 'Médico e Data são obrigatórios.' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        
        // 1. Descobre o dia da semana
        const diaDaSemana = mapDiaSemana(dataConsulta);
        
        // 2. Busca TODOS os horários de trabalho
        const [horariosTrabalho] = await connection.execute(
            'SELECT hora_inicio, hora_fim FROM agenda_medicos WHERE medico_id = ? AND dia_semana = ?',
            [medicoId, diaDaSemana]
        );

        if (horariosTrabalho.length === 0) {
            await connection.end();
            // Retorna um array de blocos vazio
            return res.json({ success: true, blocos: [], ocupados: [] });
        }

        // 3. Busca os horários já ocupados
        const [consultasOcupadas] = await connection.execute(
            'SELECT hora FROM consultas WHERE medico_id = ? AND data = ?',
            [medicoId, dataConsulta]
        );
        
        await connection.end();

        // Formata os horários ocupados para 'HH:MM'
        const ocupados = consultasOcupadas.map(c => c.hora.substring(0, 5)); 

        // 4. Mapeia TODOS os blocos para o formato {inicio, fim}
        const blocos = horariosTrabalho.map(bloco => ({
            // Remove os segundos para o formato 'HH:MM'
            inicio: bloco.hora_inicio.substring(0, 5),
            fim: bloco.hora_fim.substring(0, 5)
        }));

        res.json({ 
            success: true, 
            blocos: blocos, // Envia o array de blocos
            ocupados: ocupados
        });

    } catch (err) {
        console.error('Erro ao buscar horários:', err);
        res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
});


// =======================
// CONSULTAS
// =======================

// Agendar consulta
app.post('/agendar-consulta', async (req, res) => {
    // 1. Adicionado 'mensagem' no destructuring
    const { paciente_id, medico_id, data, hora, mensagem } = req.body; 

    if (!paciente_id || !medico_id || !data || !hora) {
        return res.status(400).json({ success: false, message: 'Os campos obrigatórios (Paciente, Médico, Data, Hora) devem ser preenchidos.' });
    }

    try {
        const connection = await mysql.createConnection(dbConfig);

        // Verificar se já existe consulta no mesmo horário
        const [existing] = await connection.execute(
            'SELECT * FROM consultas WHERE medico_id = ? AND data = ? AND hora = ?',
            [medico_id, data, hora]
        );

        if (existing.length > 0) {
            await connection.end();
            return res.status(400).json({ success: false, message: 'Horário já ocupado.' });
        }

        // 2. Adicionado 'mensagem' no comando SQL e no array de valores
        await connection.execute(
            'INSERT INTO consultas (paciente_id, medico_id, data, hora, mensagem) VALUES (?, ?, ?, ?, ?)',
            [paciente_id, medico_id, data, hora, mensagem || null] // Passa mensagem ou NULL se estiver vazia
        );

        await connection.end();
        res.json({ success: true, message: 'Consulta agendada com sucesso.' });
    } catch (err) {
        console.error('Erro ao agendar consulta:', err);
        res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
});

// Localize e substitua ESTE BLOCO NO SEU index.js:

// Localize e substitua ESTE BLOCO no seu index.js:

// Listar consultas
app.get('/consultas', async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [results] = await connection.execute(`
            SELECT c.id, 
                   p.cpf, 
                   p.nome_completo AS paciente, 
                   m.nome AS medico, 
                   DATE_FORMAT(c.data, '%d/%m/%Y') AS data, 
                   TIME_FORMAT(c.hora, '%H:%i') AS hora 
            FROM consultas c
            JOIN pacientes p ON c.paciente_id = p.id
            JOIN medicos m ON c.medico_id = m.id
            ORDER BY c.data, c.hora
        `);
        await connection.end();
        res.json(results);
    } catch (err) {
        console.error('Erro ao listar consultas:', err);
        res.status(500).json({ error: 'Falha interna ao buscar consultas no DB.' });
    }
});

// ===================================
// ROTA DELETE PARA CANCELAR CONSULTA (CORRIGIDO PARA MYSQL)
// ===================================
app.delete('/consultas/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const connection = await mysql.createConnection(dbConfig);

        const [result] = await connection.execute(
            'DELETE FROM consultas WHERE id = ?',
            [id]
        );

        await connection.end();

        if (result.affectedRows === 0) {
            // Se affectedRows for 0, significa que não encontrou a consulta com aquele ID
            return res.status(404).json({ success: false, message: 'Consulta não encontrada.' });
        }

        res.json({ success: true, message: 'Consulta cancelada com sucesso!' });
    } catch (err) {
        console.error('Erro ao cancelar consulta:', err);
        // Garante que o frontend receba um erro
        res.status(500).json({ success: false, message: 'Erro no servidor ao cancelar consulta.' }); 
    }
});


// =======================
// INICIAR SERVIDOR
// =======================
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});

// Rota DELETE para cancelar (excluir) uma consulta
app.delete('/consultas/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM consultas WHERE id = ?';
    
    db.run(sql, id, function (err) {
        if (err) {
            console.error(err.message);
            res.status(500).json({ "error": "Erro ao cancelar a consulta." });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ "message": "Consulta não encontrada." });
        } else {
            res.json({ 
                "message": `Consulta ID ${id} cancelada com sucesso.`,
                "changes": this.changes
            });
        }
    });
});

// Rota DELETE para cancelar (excluir) uma consulta
app.delete('/consultas/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const connection = await mysql.createConnection(dbConfig);

        const [result] = await connection.execute(
            'DELETE FROM consultas WHERE id = ?',
            [id]
        );

        await connection.end();

        if (result.affectedRows === 0) {
            // Se affectedRows for 0, significa que não encontrou a consulta com aquele ID
            return res.status(404).json({ success: false, message: 'Consulta não encontrada.' });
        }

        res.json({ success: true, message: 'Consulta cancelada com sucesso!' });
    } catch (err) {
        console.error('Erro ao cancelar consulta:', err);
        res.status(500).json({ success: false, message: 'Erro no servidor ao cancelar consulta.' });
    }
});

// ========================================================
// ROTA: Listar consultas de UM paciente específico
// URL: /minhas-consultas/:pacienteId
// ========================================================
app.get('/minhas-consultas/:pacienteId', async (req, res) => {
    try {
        const { pacienteId } = req.params;
        const connection = await mysql.createConnection(dbConfig);
        
        // Seleciona consultas pelo paciente_id, juntando com dados do médico
        const [results] = await connection.execute(`
            SELECT c.id, 
                   m.nome AS medico, 
                   e.nome AS especialidade,
                   DATE_FORMAT(c.data, '%d/%m/%Y') AS data, 
                   TIME_FORMAT(c.hora, '%H:%i') AS hora,
                   c.mensagem
            FROM consultas c
            JOIN medicos m ON c.medico_id = m.id
            JOIN especialidades e ON m.especialidade_id = e.id
            WHERE c.paciente_id = ?
            ORDER BY c.data, c.hora
        `, [pacienteId]);

        await connection.end();
        res.json(results);
    } catch (err) {
        console.error('Erro ao listar consultas do paciente:', err);
        res.status(500).json({ error: 'Falha interna ao buscar consultas no DB.' });
    }
});

// =========================================================
// ROTA: Listar consultas de UM paciente específico
// URL: /minhas-consultas/:pacienteId
// =========================================================
app.get('/minhas-consultas/:pacienteId', async (req, res) => {
    try {
        const { pacienteId } = req.params;
        const connection = await mysql.createConnection(dbConfig);
        
        // Seleciona consultas pelo paciente_id, juntando com dados do médico e especialidade
        const [results] = await connection.execute(`
            SELECT c.id, 
                   m.nome AS medico, 
                   e.nome AS especialidade,
                   DATE_FORMAT(c.data, '%d/%m/%Y') AS data, 
                   TIME_FORMAT(c.hora, '%H:%i') AS hora,
                   c.mensagem
            FROM consultas c
            JOIN medicos m ON c.medico_id = m.id
            JOIN especialidades e ON m.especialidade_id = e.id
            WHERE c.paciente_id = ?
            ORDER BY c.data, c.hora
        `, [pacienteId]);

        await connection.end();
        res.json(results);
    } catch (err) {
        console.error('Erro ao listar consultas do paciente:', err);
        res.status(500).json({ error: 'Falha interna ao buscar consultas no DB.' });
    }
});





// =======================
// INICIAR SERVIDOR
// =======================
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});