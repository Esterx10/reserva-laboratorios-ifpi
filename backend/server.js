require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const crypto = require("crypto");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

let ensureFotoPerfilPromise = null;
async function ensureFotoPerfilColumn() {
  if (!ensureFotoPerfilPromise) {
    ensureFotoPerfilPromise = (async () => {
      try {
        const [cols] = await pool.query(
          "SHOW COLUMNS FROM usuarios LIKE 'foto_perfil'"
        );
        if (cols.length === 0) {
          await pool.query(
            "ALTER TABLE usuarios ADD COLUMN foto_perfil LONGTEXT NULL"
          );
        }
      } catch (err) {
        ensureFotoPerfilPromise = null;
        throw err;
      }
    })();
  }
  return ensureFotoPerfilPromise;
}

const pool = mysql.createPool({
  host: process.env.MYSQLHOST || process.env.DB_HOST || "localhost",
  port: Number(process.env.MYSQLPORT || process.env.DB_PORT || 3306),
  user: process.env.MYSQLUSER || process.env.DB_USER || "root",
  password: process.env.MYSQLPASSWORD || process.env.DB_PASS || "",
  database: process.env.MYSQLDATABASE || process.env.DB_NAME || "reserva_laboratorios",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true
});

const VALID_SLOTS = new Set([
  "slot-1", "slot-2", "slot-3", "slot-4", "slot-5",
  "slot-6", "slot-7", "slot-8", "slot-9",
  "slot-10", "slot-11", "slot-12", "slot-13"
]);

function getLocalDateString() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Sao_Paulo"
  });
}

function isValidDateString(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizePersonName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function readRequestUser(req) {
  const rawPerfil = req.body?.perfil || req.headers["x-user-perfil"] || "";
  const rawNomeHeader = req.headers["x-user-nome"];
  let decodedHeaderName = "";
  if (typeof rawNomeHeader === "string" && rawNomeHeader) {
    try {
      decodedHeaderName = decodeURIComponent(rawNomeHeader);
    } catch (_err) {
      decodedHeaderName = rawNomeHeader;
    }
  }
  const rawNome = req.body?.nome || decodedHeaderName || "";

  return {
    perfil: String(rawPerfil).trim().toLowerCase(),
    nome: String(rawNome).trim()
  };
}

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(8).toString("hex");
  const derived = crypto.scryptSync(plainPassword, salt, 32).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedPassword) {
  if (typeof storedPassword !== "string" || !storedPassword) {
    return false;
  }
  if (storedPassword.startsWith("scrypt:")) {
    const parts = storedPassword.split(":");
    if (parts.length !== 3) return false;
    const [, salt, storedHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 32);
    const storedBuf = Buffer.from(storedHex, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }
  return storedPassword === plainPassword;
}

async function resolveLabId(rawLabId) {
  if (typeof rawLabId === "number" && Number.isInteger(rawLabId) && rawLabId > 0) {
    return rawLabId;
  }
  if (typeof rawLabId === "string" && /^\d+$/.test(rawLabId.trim())) {
    return Number(rawLabId.trim());
  }
  if (typeof rawLabId === "string" && rawLabId.trim()) {
    const [rows] = await pool.query(
      "SELECT id FROM laboratorios WHERE codigo = ? LIMIT 1",
      [rawLabId.trim()]
    );
    if (rows.length > 0) {
      return rows[0].id;
    }
  }
  return null;
}

const path = require('path');
app.use(express.static(path.join(__dirname, '..')));

// GET /api/reservas - Lista laboratórios e reservas da data selecionada
app.get("/api/reservas", async (req, res) => {
  try {
    const dataReserva = isValidDateString(req.query.data)
      ? req.query.data
      : getLocalDateString();

    const [laboratorios] = await pool.query(
      "SELECT id, codigo, nome, campus FROM laboratorios ORDER BY id ASC"
    );

    let reservasQuery = `
      SELECT
        r.id,
        r.laboratorio_id,
        l.codigo AS laboratorio_codigo,
        l.nome AS laboratorio_nome,
        r.data_reserva,
        r.horario_slot,
        r.professor,
        r.disciplina,
        r.atividade,
        r.status,
        r.criado_em,
        r.atualizado_em
      FROM reservas r
      INNER JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.data_reserva = ?
    `;
    const params = [dataReserva];

    if (req.query.laboratorio_id) {
      const labId = await resolveLabId(req.query.laboratorio_id);
      if (labId) {
        reservasQuery += " AND r.laboratorio_id = ?";
        params.push(labId);
      }
    }

    reservasQuery += " ORDER BY r.laboratorio_id ASC, r.horario_slot ASC";

    const [reservas] = await pool.query(reservasQuery, params);

    res.json({
      data: dataReserva,
      laboratorios,
      reservas
    });
  } catch (error) {
    console.error("Erro ao consultar reservas:", error);
    res.status(500).json({ error: "Erro interno ao consultar reservas." });
  }
});

// POST /api/reservas - Cria nova solicitação de reserva (trata ER_DUP_ENTRY como 409)
app.post("/api/reservas", async (req, res) => {
  try {
    const {
      laboratorio_id: rawLabId,
      data_reserva: rawDate,
      horario_slot: horarioSlot,
      professor,
      disciplina,
      atividade
    } = req.body || {};

    const laboratorioId = await resolveLabId(rawLabId);
    const dataReserva = isValidDateString(rawDate) ? rawDate : getLocalDateString();
    const professorClean = typeof professor === "string" ? professor.trim() : "";
    const disciplinaClean = typeof disciplina === "string" ? disciplina.trim() : "";
    const atividadeClean = typeof atividade === "string" ? atividade.trim() : "";

    if (!laboratorioId) {
      return res.status(400).json({ error: "Laboratório inválido ou não informado." });
    }

    if (!VALID_SLOTS.has(horarioSlot)) {
      return res.status(400).json({ error: "Horário informado é inválido." });
    }

    if (!professorClean || !disciplinaClean) {
      return res.status(400).json({
        error: "Os campos professor e disciplina são obrigatórios."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO reservas (laboratorio_id, data_reserva, horario_slot, professor, disciplina, atividade, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Pendente de Autorização')`,
      [
        laboratorioId,
        dataReserva,
        horarioSlot,
        professorClean,
        disciplinaClean,
        atividadeClean || null
      ]
    );

    const [createdRows] = await pool.query(
      `SELECT
        r.id,
        r.laboratorio_id,
        l.codigo AS laboratorio_codigo,
        l.nome AS laboratorio_nome,
        r.data_reserva,
        r.horario_slot,
        r.professor,
        r.disciplina,
        r.atividade,
        r.status
      FROM reservas r
      INNER JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.id = ?`,
      [result.insertId]
    );

    return res.status(201).json(createdRows[0]);
  } catch (error) {
    if (error && (error.code === "ER_DUP_ENTRY" || error.errno === 1062)) {
      return res.status(409).json({
        error:
          "Conflito detectado: este laboratório já possui uma solicitação pendente ou está reservado neste horário."
      });
    }

    console.error("Erro ao registrar reserva:", error?.message || error, error);
    return res.status(500).json({ error: "Erro interno ao registrar reserva." });
  }
});

// PATCH /api/reservas/:id/aprovar - Coordenador aprova solicitação pendente -> Reservado
app.patch("/api/reservas/:id/aprovar", async (req, res) => {
  try {
    const reservaId = Number(req.params.id);
    if (!Number.isInteger(reservaId) || reservaId <= 0) {
      return res.status(400).json({ error: "Identificador de reserva inválido." });
    }

    const [existing] = await pool.query(
      "SELECT id, status FROM reservas WHERE id = ? LIMIT 1",
      [reservaId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: "Reserva não encontrada." });
    }

    await pool.query(
      "UPDATE reservas SET status = 'Reservado' WHERE id = ?",
      [reservaId]
    );

    const [updated] = await pool.query(
      `SELECT
        r.id,
        r.laboratorio_id,
        l.codigo AS laboratorio_codigo,
        l.nome AS laboratorio_nome,
        r.data_reserva,
        r.horario_slot,
        r.professor,
        r.disciplina,
        r.status
      FROM reservas r
      INNER JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.id = ?`,
      [reservaId]
    );

    return res.json(updated[0]);
  } catch (error) {
    console.error("Erro ao aprovar reserva:", error);
    return res.status(500).json({ error: "Erro interno ao aprovar reserva." });
  }
});

// DELETE /api/reservas/:id - Cancela reserva (dono ou coordenador) ou recusa solicitação
app.delete("/api/reservas/:id", async (req, res) => {
  try {
    const reservaId = Number(req.params.id);
    if (!Number.isInteger(reservaId) || reservaId <= 0) {
      return res.status(400).json({ error: "Identificador de reserva inválido." });
    }

    const [existing] = await pool.query(
      "SELECT id, professor, status FROM reservas WHERE id = ? LIMIT 1",
      [reservaId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: "Reserva não encontrada." });
    }

    const requestUser = readRequestUser(req);
    if (requestUser.perfil !== "coordenador") {
      if (requestUser.perfil !== "professor") {
        return res.status(403).json({
          error: "Permissão negada para cancelar esta reserva."
        });
      }

      const isOwner =
        Boolean(requestUser.nome) &&
        normalizePersonName(existing[0].professor) === normalizePersonName(requestUser.nome);

      if (!isOwner) {
        return res.status(403).json({
          error: "Acesso negado: você só pode cancelar suas próprias reservas."
        });
      }
    }

    const [result] = await pool.query("DELETE FROM reservas WHERE id = ?", [
      reservaId
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Reserva não encontrada." });
    }

    return res.json({
      message: "Reserva removida com sucesso.",
      id: reservaId
    });
  } catch (error) {
    console.error("Erro ao excluir reserva:", error);
    return res.status(500).json({ error: "Erro interno ao excluir reserva." });
  }
});
app.post("/api/laboratorios", async (req, res) => {
  try {
    const nome = (req.body.nome || "").trim();
    const campus = (req.body.campus || "IFPI - Campus Angical").trim();
    if (!nome) {
      return res.status(400).json({ error: "Informe o nome do laboratório." });
    }

    const codigo =
      (req.body.codigo || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-") || "lab-" + Date.now();

    const [result] = await pool.query(
      "INSERT INTO laboratorios (nome, codigo, campus) VALUES (?, ?, ?)",
      [nome, codigo, campus]
    );

    return res.status(201).json({
      id: result.insertId,
      nome,
      codigo,
      campus
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Já existe um laboratório com esse código." });
    }
    console.error("Erro ao criar laboratório:", err);
    return res.status(500).json({ error: "Erro ao cadastrar laboratório." });
  }
});

// DELETE /api/laboratorios/:id - Exclui laboratório e reservas vinculadas (apenas Coordenador)
app.delete("/api/laboratorios/:id", async (req, res) => {
  const requestUser = readRequestUser(req);
  if (requestUser.perfil !== "coordenador") {
    return res.status(403).json({
      error: "Acesso negado: apenas coordenadores podem excluir laboratórios."
    });
  }

  let connection;
  try {
    const labId = await resolveLabId(req.params.id);
    if (!labId) {
      return res.status(400).json({ error: "Identificador de laboratório inválido." });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [existing] = await connection.query(
      "SELECT id, nome FROM laboratorios WHERE id = ? LIMIT 1",
      [labId]
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Laboratório não encontrado." });
    }

    await connection.query("DELETE FROM reservas WHERE laboratorio_id = ?", [labId]);
    await connection.query("DELETE FROM laboratorios WHERE id = ?", [labId]);

    await connection.commit();
    return res.json({
      message: "Laboratório excluído com sucesso.",
      id: labId,
      nome: existing[0].nome
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error("Erro ao excluir laboratório:", error);
    return res.status(500).json({ error: "Erro interno ao excluir laboratório." });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// POST /api/auth/cadastro - Cadastra novo usuário sempre com perfil 'professor'
app.post("/api/auth/cadastro", async (req, res) => {
  try {
    await ensureFotoPerfilColumn();

    const { nome, email, senha } = req.body || {};
    const nomeClean = typeof nome === "string" ? nome.trim() : "";
    const emailClean = typeof email === "string" ? email.trim().toLowerCase() : "";
    const senhaRaw = typeof senha === "string" ? senha : "";

    if (!nomeClean || !emailClean || !senhaRaw) {
      return res.status(400).json({
        error: "Os campos nome, e-mail e senha são obrigatórios."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      return res.status(400).json({ error: "Informe um e-mail válido." });
    }

    // Perfil sempre forçado para 'professor', ignorando qualquer valor enviado no body
    const perfil = "professor";
    const senhaHash = hashPassword(senhaRaw);

    const [result] = await pool.query(
      "INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)",
      [nomeClean, emailClean, senhaHash, perfil]
    );

    return res.status(201).json({
      id: result.insertId,
      nome: nomeClean,
      email: emailClean,
      perfil,
      foto_perfil: null
    });
  } catch (error) {
    if (error && (error.code === "ER_DUP_ENTRY" || error.errno === 1062)) {
      return res.status(409).json({
        error: "Já existe uma conta cadastrada com este e-mail."
      });
    }
    console.error("Erro ao cadastrar usuário:", error);
    return res.status(500).json({ error: "Erro interno ao cadastrar usuário." });
  }
});

// POST /api/auth/login - Valida e-mail e senha e retorna dados do usuário
app.post("/api/auth/login", async (req, res) => {
  try {
    await ensureFotoPerfilColumn();

    const { email, senha } = req.body || {};
    const emailClean = typeof email === "string" ? email.trim().toLowerCase() : "";
    const senhaRaw = typeof senha === "string" ? senha : "";

    if (!emailClean || !senhaRaw) {
      return res.status(400).json({
        error: "Informe e-mail e senha para entrar."
      });
    }

    const [rows] = await pool.query(
      "SELECT id, nome, email, senha, perfil, foto_perfil FROM usuarios WHERE LOWER(email) = ? LIMIT 1",
      [emailClean]
    );

    if (rows.length === 0 || !verifyPassword(senhaRaw, rows[0].senha)) {
      return res.status(401).json({ error: "E-mail ou senha inválidos." });
    }

    const usuario = rows[0];
    return res.json({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      foto_perfil: usuario.foto_perfil || null
    });
  } catch (error) {
    console.error("Erro ao realizar login:", error);
    return res.status(500).json({ error: "Erro interno ao autenticar usuário." });
  }
});

// PUT /api/auth/perfil - Atualiza nome e/ou foto_perfil do usuário autenticado no MySQL
app.put("/api/auth/perfil", async (req, res) => {
  try {
    await ensureFotoPerfilColumn();

    const body = req.body || {};
    const rawId = body.id !== undefined ? body.id : req.headers["x-user-id"];
    const rawEmail = body.email !== undefined ? body.email : req.headers["x-user-email"];
    const userId = Number(rawId);
    const userEmail = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if ((!Number.isInteger(userId) || userId <= 0) && !userEmail) {
      return res.status(400).json({ error: "Usuário autenticado não identificado." });
    }

    let rows = [];
    if (Number.isInteger(userId) && userId > 0) {
      const [foundById] = await pool.query(
        "SELECT id, nome, email, perfil, foto_perfil FROM usuarios WHERE id = ? LIMIT 1",
        [userId]
      );
      rows = foundById;
    }
    if (rows.length === 0 && userEmail) {
      const [foundByEmail] = await pool.query(
        "SELECT id, nome, email, perfil, foto_perfil FROM usuarios WHERE LOWER(email) = ? LIMIT 1",
        [userEmail]
      );
      rows = foundByEmail;
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const usuario = rows[0];

    let nextNome = usuario.nome;
    if (body.nome !== undefined) {
      const nomeClean = typeof body.nome === "string" ? body.nome.trim() : "";
      if (!nomeClean) {
        return res.status(400).json({ error: "O nome não pode ficar vazio." });
      }
      nextNome = nomeClean.slice(0, 120);
    }

    let nextFotoPerfil = usuario.foto_perfil || null;
    if (body.foto_perfil !== undefined) {
      if (body.foto_perfil === null || body.foto_perfil === "") {
        nextFotoPerfil = null;
      } else if (typeof body.foto_perfil === "string") {
        const fotoClean = body.foto_perfil.trim();
        if (!fotoClean) {
          nextFotoPerfil = null;
        } else if (
          !/^(data:image\/[a-z0-9.+-]+;base64,|https?:\/\/)/i.test(fotoClean)
        ) {
          return res.status(400).json({ error: "Formato de foto inválido." });
        } else {
          nextFotoPerfil = fotoClean;
        }
      } else {
        return res.status(400).json({ error: "Formato de foto inválido." });
      }
    }

    await pool.query(
      "UPDATE usuarios SET nome = ?, foto_perfil = ? WHERE id = ?",
      [nextNome, nextFotoPerfil, usuario.id]
    );

    return res.json({
      id: usuario.id,
      nome: nextNome,
      email: usuario.email,
      perfil: usuario.perfil,
      foto_perfil: nextFotoPerfil
    });
  } catch (error) {
    console.error("Erro ao atualizar perfil:", error);
    return res.status(500).json({ error: "Erro interno ao atualizar perfil." });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor da API rodando em http://localhost:${PORT}`);
});
