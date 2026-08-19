const express = require("express");
const db = require("../db");
const { exigirLogin, escoparPorEmpresa } = require("../auth");

const router = express.Router();

// Toda rota aqui exige login, e "escoparPorEmpresa" define automaticamente
// de qual empresa os dados devem vir (com base no token, nunca no que o
// front-end manda). E essa a trava que impede uma empresa ver dado de outra.
router.use(exigirLogin, escoparPorEmpresa);

// GET /api/clientes -> lista os clientes SOMENTE da empresa do usuario logado
router.get("/", (req, res) => {
  if (!req.empresaId) {
    return res
      .status(400)
      .json({ erro: "Informe ?empresa_id= (voce esta logado como superadmin)." });
  }

  const clientes = db
    .prepare("SELECT * FROM clientes WHERE empresa_id = ? ORDER BY nome")
    .all(req.empresaId);

  res.json(clientes);
});

// POST /api/clientes -> cria cliente dentro da empresa do usuario logado
router.post("/", (req, res) => {
  const { nome, documento, telefone, email } = req.body || {};

  if (!req.empresaId) {
    return res.status(400).json({ erro: "Usuario nao esta vinculado a uma empresa." });
  }
  if (!nome) {
    return res.status(400).json({ erro: "Informe o nome do cliente." });
  }

  const info = db
    .prepare(
      `INSERT INTO clientes (empresa_id, nome, documento, telefone, email)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(req.empresaId, nome, documento || null, telefone || null, email || null);

  res.status(201).json(
    db.prepare("SELECT * FROM clientes WHERE id = ?").get(info.lastInsertRowid)
  );
});

module.exports = router;
