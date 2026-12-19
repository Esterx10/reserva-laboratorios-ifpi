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
  const rawPerfil = req.headers["x-user-perfil"] || req.body?.perfil || "";
  const rawNomeHeader = req.headers["x-user-nome"];
  let decodedHeaderName = "";
  if (typeof rawNomeHeader === "string" && rawNomeHeader) {
    try {
      decodedHeaderName = decodeURIComponent(rawNomeHeader);
    } catch (_err) {
      decodedHeaderName = rawNomeHeader;
    }
  }
  const rawNome = decodedHeaderName || req.body?.nome || "";
  const rawId = req.headers["x-user-id"] || req.body?.actingUserId || "";
  const rawEmail = req.headers["x-user-email"] || req.body?.actingUserEmail || "";
  const parsedId = Number(rawId);

  return {
    id: Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null,
    email: String(rawEmail).trim().toLowerCase(),
    perfil: String(rawPerfil).trim().toLowerCase(),
    nome: String(rawNome).trim()
  };
}

function expandDateRangeExcludingSundays(startIso, endIso) {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const start = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return null;
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  if (diffDays > 60) {
    return { error: "O intervalo máximo permitido é de 60 dias por solicitação." };
  }
  const dates = [];
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    if (cursor.getUTCDay() !== 0) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return { dates };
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
        r.atividade AS descricao_atividade,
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

// POST /api/reservas - Cria nova solicitação de reserva (suporta único ou múltiplos horários/dias com checagem atômica)
app.post("/api/reservas", async (req, res) => {
  const body = req.body || {};
  const isBatchMode =
    Array.isArray(body.horarios) ||
    Array.isArray(body.datas) ||
    Boolean(body.data_inicio) ||
    Boolean(body.data_fim);

  let connection;
  try {
    const {
      laboratorio_id: rawLabId,
      data_reserva: rawDate,
      data_inicio: rawStartDate,
      data_fim: rawEndDate,
      datas: rawDates,
      horario_slot: horarioSlot,
      horarios: rawHorarios,
      professor,
      disciplina,
      atividade,
      descricao_atividade: descricaoAtividade
    } = body;

    const laboratorioId = await resolveLabId(rawLabId);
    const professorClean = typeof professor === "string" ? professor.trim() : "";
    const disciplinaClean = typeof disciplina === "string" ? disciplina.trim() : "";
    const rawAtividade =
      descricaoAtividade !== undefined ? descricaoAtividade : atividade;
    const atividadeClean = typeof rawAtividade === "string" ? rawAtividade.trim() : "";

    if (!laboratorioId) {
      return res.status(400).json({ error: "Laboratório inválido ou não informado." });
    }

    if (!professorClean || !disciplinaClean) {
      return res.status(400).json({
        error: "Os campos professor e disciplina são obrigatórios."
      });
    }

    // Monta lista de slots solicitados
    let requestedSlots = [];
    if (Array.isArray(rawHorarios) && rawHorarios.length > 0) {
      requestedSlots = rawHorarios.map((s) => String(s || "").trim());
    } else if (horarioSlot) {
      requestedSlots = [String(horarioSlot).trim()];
    }

    if (requestedSlots.length === 0 || requestedSlots.some((s) => !VALID_SLOTS.has(s))) {
      return res.status(400).json({ error: "Horário informado é inválido." });
    }
    const uniqueSlots = [...new Set(requestedSlots)];

    // Monta lista de datas solicitadas
    let uniqueDates = [];
    if (Array.isArray(rawDates) && rawDates.length > 0) {
      const invalidDate = rawDates.find((d) => !isValidDateString(d));
      if (invalidDate) {
        return res.status(400).json({ error: "Uma das datas informadas é inválida." });
      }
      uniqueDates = [...new Set(rawDates)];
    } else if (rawStartDate || rawEndDate) {
      const startIso = isValidDateString(rawStartDate)
        ? rawStartDate
        : isValidDateString(rawDate)
          ? rawDate
          : getLocalDateString();
      const endIso = isValidDateString(rawEndDate) ? rawEndDate : startIso;
      if (!isValidDateString(startIso) || !isValidDateString(endIso)) {
        return res.status(400).json({ error: "Intervalo de datas inválido." });
      }
      const expanded = expandDateRangeExcludingSundays(startIso, endIso);
      if (!expanded) {
        return res.status(400).json({
          error: "A data final deve ser igual ou posterior à data inicial."
        });
      }
      if (expanded.error) {
        return res.status(400).json({ error: expanded.error });
      }
      if (expanded.dates.length === 0) {
        return res.status(400).json({
          error: "O intervalo selecionado contém apenas domingo, que não possui horário de reserva."
        });
      }
      uniqueDates = expanded.dates;
    } else {
      const singleDate = isValidDateString(rawDate) ? rawDate : getLocalDateString();
      uniqueDates = [singleDate];
    }

    const pairs = [];
    for (const d of uniqueDates) {
      for (const s of uniqueSlots) {
        pairs.push({ data_reserva: d, horario_slot: s });
      }
    }

    if (pairs.length > 150) {
      return res.status(400).json({
        error: "Limite máximo de 150 horários por solicitação múltipla excedido."
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Verifica conflitos individualmente antes de gravar qualquer registro
    const datePlaceholders = uniqueDates.map(() => "?").join(", ");
    const slotPlaceholders = uniqueSlots.map(() => "?").join(", ");
    const [existingConflicts] = await connection.query(
      `SELECT data_reserva, horario_slot
       FROM reservas
       WHERE laboratorio_id = ?
         AND data_reserva IN (${datePlaceholders})
         AND horario_slot IN (${slotPlaceholders})
       FOR UPDATE`,
      [laboratorioId, ...uniqueDates, ...uniqueSlots]
    );

    const existingSet = new Set(
      existingConflicts.map((row) => `${row.data_reserva}|${row.horario_slot}`)
    );
    const conflicts = pairs.filter((p) =>
      existingSet.has(`${p.data_reserva}|${p.horario_slot}`)
    );

    if (conflicts.length > 0) {
      await connection.rollback();
      const firstConflict = conflicts[0];
      return res.status(409).json({
        error:
          conflicts.length === 1
            ? `Conflito detectado em ${firstConflict.data_reserva} (${firstConflict.horario_slot}): este horário já possui solicitação pendente ou reserva.`
            : `Conflito detectado em ${conflicts.length} horários (ex.: ${firstConflict.data_reserva} / ${firstConflict.horario_slot}). Nenhuma reserva foi salva.`,
        conflicts
      });
    }

    const insertedIds = [];
    for (const pair of pairs) {
      const [result] = await connection.query(
        `INSERT INTO reservas (laboratorio_id, data_reserva, horario_slot, professor, disciplina, atividade, status)
         VALUES (?, ?, ?, ?, ?, ?, 'Pendente de Autorização')`,
        [
          laboratorioId,
          pair.data_reserva,
          pair.horario_slot,
          professorClean,
          disciplinaClean,
          atividadeClean || null
        ]
      );
      insertedIds.push(result.insertId);
    }

    const idPlaceholders = insertedIds.map(() => "?").join(", ");
    const [createdRows] = await connection.query(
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
        r.atividade AS descricao_atividade,
        r.status
      FROM reservas r
      INNER JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.id IN (${idPlaceholders})
      ORDER BY r.data_reserva ASC, r.horario_slot ASC`,
      insertedIds
    );

    await connection.commit();

    if (!isBatchMode && createdRows.length === 1) {
      return res.status(201).json(createdRows[0]);
    }
    return res.status(201).json({
      count: createdRows.length,
      reservas: createdRows
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (_rbErr) {}
    }
    if (error && (error.code === "ER_DUP_ENTRY" || error.errno === 1062)) {
      return res.status(409).json({
        error:
          "Conflito detectado: este laboratório já possui uma solicitação pendente ou está reservado neste horário."
      });
    }

    console.error("Erro ao registrar reserva:", error?.message || error, error);
    return res.status(500).json({ error: "Erro interno ao registrar reserva." });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// PUT /api/reservas/:id - Edita matéria, horário, data ou descrição da atividade (dono ou coordenador)
app.put("/api/reservas/:id", async (req, res) => {
  try {
    const reservaId = Number(req.params.id);
    if (!Number.isInteger(reservaId) || reservaId <= 0) {
      return res.status(400).json({ error: "Identificador de reserva inválido." });
    }

    const [existingRows] = await pool.query(
      "SELECT id, laboratorio_id, data_reserva, horario_slot, professor, disciplina, atividade, status FROM reservas WHERE id = ? LIMIT 1",
      [reservaId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "Reserva não encontrada." });
    }

    const existing = existingRows[0];
    const requestUser = readRequestUser(req);
    if (requestUser.perfil !== "coordenador") {
      if (requestUser.perfil !== "professor") {
        return res.status(403).json({ error: "Permissão negada para editar esta reserva." });
      }
      const isOwner =
        Boolean(requestUser.nome) &&
        normalizePersonName(existing.professor) === normalizePersonName(requestUser.nome);
      if (!isOwner) {
        return res.status(403).json({
          error: "Acesso negado: você só pode editar suas próprias reservas."
        });
      }
    }

    const body = req.body || {};
    let nextLabId = existing.laboratorio_id;
    if (body.laboratorio_id !== undefined) {
      const resolved = await resolveLabId(body.laboratorio_id);
      if (!resolved) {
        return res.status(400).json({ error: "Laboratório inválido." });
      }
      nextLabId = resolved;
    }

    let nextDate = existing.data_reserva;
    if (body.data_reserva !== undefined) {
      if (!isValidDateString(body.data_reserva)) {
        return res.status(400).json({ error: "Data da reserva inválida." });
      }
      nextDate = body.data_reserva;
    }

    let nextSlot = existing.horario_slot;
    if (body.horario_slot !== undefined) {
      const slotClean = String(body.horario_slot || "").trim();
      if (!VALID_SLOTS.has(slotClean)) {
        return res.status(400).json({ error: "Horário informado é inválido." });
      }
      nextSlot = slotClean;
    }

    let nextDisciplina = existing.disciplina;
    if (body.disciplina !== undefined) {
      const discClean = typeof body.disciplina === "string" ? body.disciplina.trim() : "";
      if (!discClean) {
        return res.status(400).json({ error: "O campo disciplina é obrigatório." });
      }
      nextDisciplina = discClean;
    }

    let nextProfessor = existing.professor;
    if (body.professor !== undefined && requestUser.perfil === "coordenador") {
      const profClean = typeof body.professor === "string" ? body.professor.trim() : "";
      if (!profClean) {
        return res.status(400).json({ error: "O campo professor é obrigatório." });
      }
      nextProfessor = profClean;
    }

    let nextAtividade = existing.atividade || null;
    const rawAtividade =
      body.descricao_atividade !== undefined ? body.descricao_atividade : body.atividade;
    if (rawAtividade !== undefined) {
      const atvClean = typeof rawAtividade === "string" ? rawAtividade.trim() : "";
      nextAtividade = atvClean || null;
    }

    const [conflictRows] = await pool.query(
      `SELECT id FROM reservas
       WHERE laboratorio_id = ? AND data_reserva = ? AND horario_slot = ? AND id <> ?
       LIMIT 1`,
      [nextLabId, nextDate, nextSlot, reservaId]
    );
    if (conflictRows.length > 0) {
      return res.status(409).json({
        error: "Conflito detectado: já existe uma reserva ou solicitação pendente neste horário."
      });
    }

    await pool.query(
      `UPDATE reservas
       SET laboratorio_id = ?, data_reserva = ?, horario_slot = ?, professor = ?, disciplina = ?, atividade = ?
       WHERE id = ?`,
      [nextLabId, nextDate, nextSlot, nextProfessor, nextDisciplina, nextAtividade, reservaId]
    );

    const [updatedRows] = await pool.query(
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
        r.atividade AS descricao_atividade,
        r.status
      FROM reservas r
      INNER JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.id = ?`,
      [reservaId]
    );

    return res.json(updatedRows[0]);
  } catch (error) {
    if (error && (error.code === "ER_DUP_ENTRY" || error.errno === 1062)) {
      return res.status(409).json({
        error: "Conflito detectado: já existe uma reserva ou solicitação pendente neste horário."
      });
    }
    console.error("Erro ao editar reserva:", error);
    return res.status(500).json({ error: "Erro interno ao editar reserva." });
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

// PUT /api/laboratorios/:id - Edita nome/campus do laboratório (apenas Coordenador)
app.put("/api/laboratorios/:id", async (req, res) => {
  const requestUser = readRequestUser(req);
  if (requestUser.perfil !== "coordenador") {
    return res.status(403).json({
      error: "Acesso negado: apenas coordenadores podem editar laboratórios."
    });
  }

  try {
    const labId = await resolveLabId(req.params.id);
    if (!labId) {
      return res.status(400).json({ error: "Identificador de laboratório inválido." });
    }

    const [existing] = await pool.query(
      "SELECT id, codigo, nome, campus FROM laboratorios WHERE id = ? LIMIT 1",
      [labId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ error: "Laboratório não encontrado." });
    }

    const nomeClean = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
    if (!nomeClean) {
      return res.status(400).json({ error: "Informe o nome do laboratório." });
    }

    const nextCampus =
      req.body?.campus !== undefined
        ? String(req.body.campus || "").trim() || existing[0].campus
        : existing[0].campus;

    await pool.query(
      "UPDATE laboratorios SET nome = ?, campus = ? WHERE id = ?",
      [nomeClean, nextCampus, labId]
    );

    return res.json({
      id: labId,
      codigo: existing[0].codigo,
      nome: nomeClean,
      campus: nextCampus
    });
  } catch (error) {
    console.error("Erro ao editar laboratório:", error);
    return res.status(500).json({ error: "Erro interno ao editar laboratório." });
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

// GET /api/usuarios - Lista todos os usuários cadastrados sem expor senha (exclusivo Coordenador)
app.get("/api/usuarios", async (req, res) => {
  const requestUser = readRequestUser(req);
  if (requestUser.perfil !== "coordenador") {
    return res.status(403).json({
      error: "Acesso negado: apenas coordenadores podem listar usuários."
    });
  }

  try {
    const [rows] = await pool.query(
      "SELECT id, nome, email, perfil, criado_em FROM usuarios ORDER BY nome ASC, id ASC"
    );
    return res.json(rows);
  } catch (error) {
    // Caso a coluna criado_em não exista em alguma base antiga, faz fallback seguro sem expor senha
    if (error && error.code === "ER_BAD_FIELD_ERROR") {
      try {
        const [rows] = await pool.query(
          "SELECT id, nome, email, perfil FROM usuarios ORDER BY nome ASC, id ASC"
        );
        return res.json(rows);
      } catch (innerErr) {
        console.error("Erro ao listar usuários:", innerErr);
      }
    }
    console.error("Erro ao listar usuários:", error);
    return res.status(500).json({ error: "Erro interno ao listar usuários." });
  }
});

// PATCH /api/usuarios/:id/perfil - Alterna perfil entre 'professor' e 'coordenador' (exclusivo Coordenador)
app.patch("/api/usuarios/:id/perfil", async (req, res) => {
  const requestUser = readRequestUser(req);
  if (requestUser.perfil !== "coordenador") {
    return res.status(403).json({
      error: "Acesso negado: apenas coordenadores podem alterar perfis de usuários."
    });
  }

  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: "Identificador de usuário inválido." });
    }

    const nextPerfil = String(req.body?.perfil || "").trim().toLowerCase();
    if (nextPerfil !== "professor" && nextPerfil !== "coordenador") {
      return res.status(400).json({ error: "Perfil inválido. Use 'professor' ou 'coordenador'." });
    }

    const [rows] = await pool.query(
      "SELECT id, nome, email, perfil FROM usuarios WHERE id = ? LIMIT 1",
      [targetId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const targetUser = rows[0];
    const isSelf =
      (requestUser.id && Number(targetUser.id) === requestUser.id) ||
      (requestUser.email && String(targetUser.email || "").trim().toLowerCase() === requestUser.email);

    if (isSelf && nextPerfil !== "coordenador") {
      return res.status(403).json({
        error: "Você não pode rebaixar a sua própria conta de coordenador."
      });
    }

    await pool.query("UPDATE usuarios SET perfil = ? WHERE id = ?", [
      nextPerfil,
      targetId
    ]);

    return res.json({
      id: targetUser.id,
      nome: targetUser.nome,
      email: targetUser.email,
      perfil: nextPerfil
    });
  } catch (error) {
    console.error("Erro ao atualizar perfil do usuário:", error);
    return res.status(500).json({ error: "Erro interno ao atualizar perfil do usuário." });
  }
});

// PATCH /api/usuarios/:id/resetar-senha - Coordenador define nova senha temporária (hash scrypt)
app.patch("/api/usuarios/:id/resetar-senha", async (req, res) => {
  const requestUser = readRequestUser(req);
  if (requestUser.perfil !== "coordenador") {
    return res.status(403).json({
      error: "Acesso negado: apenas coordenadores podem redefinir senhas de usuários."
    });
  }

  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: "Identificador de usuário inválido." });
    }

    const rawNovaSenha = typeof req.body?.novaSenha === "string" ? req.body.novaSenha : "";
    if (!rawNovaSenha || rawNovaSenha.length < 6) {
      return res.status(400).json({
        error: "Informe uma nova senha temporária com pelo menos 6 caracteres."
      });
    }

    const [rows] = await pool.query(
      "SELECT id, nome, email FROM usuarios WHERE id = ? LIMIT 1",
      [targetId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const targetUser = rows[0];
    const senhaHash = hashPassword(rawNovaSenha);
    await pool.query("UPDATE usuarios SET senha = ? WHERE id = ?", [
      senhaHash,
      targetId
    ]);

    return res.json({
      id: targetUser.id,
      nome: targetUser.nome,
      email: targetUser.email,
      message: "Senha redefinida com sucesso."
    });
  } catch (error) {
    console.error("Erro ao redefinir senha do usuário:", error);
    return res.status(500).json({ error: "Erro interno ao redefinir senha do usuário." });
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

// PUT /api/auth/senha - Altera a senha do usuário autenticado validando a senha atual via scrypt
app.put("/api/auth/senha", async (req, res) => {
  try {
    const body = req.body || {};
    const rawId = body.id !== undefined ? body.id : req.headers["x-user-id"];
    const rawEmail = body.email !== undefined ? body.email : req.headers["x-user-email"];
    const userId = Number(rawId);
    const userEmail = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const senhaAtual = typeof body.senhaAtual === "string" ? body.senhaAtual : "";
    const novaSenha = typeof body.novaSenha === "string" ? body.novaSenha : "";

    if ((!Number.isInteger(userId) || userId <= 0) && !userEmail) {
      return res.status(400).json({ error: "Usuário autenticado não identificado." });
    }

    if (!senhaAtual || !novaSenha) {
      return res.status(400).json({
        error: "Informe a senha atual e a nova senha."
      });
    }

    if (novaSenha.length < 6) {
      return res.status(400).json({
        error: "A nova senha deve ter pelo menos 6 caracteres."
      });
    }

    let rows = [];
    if (Number.isInteger(userId) && userId > 0) {
      const [foundById] = await pool.query(
        "SELECT id, senha FROM usuarios WHERE id = ? LIMIT 1",
        [userId]
      );
      rows = foundById;
    }
    if (rows.length === 0 && userEmail) {
      const [foundByEmail] = await pool.query(
        "SELECT id, senha FROM usuarios WHERE LOWER(email) = ? LIMIT 1",
        [userEmail]
      );
      rows = foundByEmail;
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const usuario = rows[0];
    if (!verifyPassword(senhaAtual, usuario.senha)) {
      return res.status(401).json({ error: "A senha atual está incorreta." });
    }

    const novaSenhaHash = hashPassword(novaSenha);
    await pool.query("UPDATE usuarios SET senha = ? WHERE id = ?", [
      novaSenhaHash,
      usuario.id
    ]);

    return res.json({ message: "Senha alterada com sucesso." });
  } catch (error) {
    console.error("Erro ao alterar senha:", error);
    return res.status(500).json({ error: "Erro interno ao alterar senha." });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor da API rodando em http://localhost:${PORT}`);
});
