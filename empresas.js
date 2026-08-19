const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { exigirLogin, exigirSuperadmin } = require("../auth");

const router = express.Router();

// Todas as rotas abaixo exigem estar logado E ser o superadmin (voce).
// E aqui que fica o controle: so voce cadastra/edita empresas clientes.
router.use(exigirLogin, exigirSuperadmin);

// GET /api/empresas -> lista todas as empresas clientes
router.get("/", (req, res) => {
  const empresas = db.prepare("SELECT * FROM empresas ORDER BY id DESC").all();
  res.json(empresas);
});

// POST /api/empresas
// Cadastra uma nova empresa cliente E ja cria o usuario admin dela.
// Body esperado: { razao_social, cnpj, plano, admin_nome, admin_email, admin_senha }
router.post("/", (req, res) => {
  const {
    razao_social,
    cnpj,
    plano = "basico",
    admin_nome,
    admin_email,
    admin_senha,
  } = req.body || {};

  if (!razao_social || !admin_nome || !admin_email || !admin_senha) {
    return res.status(400).json({
      erro:
        "Informe razao_social, admin_nome, admin_email e admin_senha.",
    });
  }

  const criarTudo = db.transaction(() => {
    const infoEmpresa = db
      .prepare(
        "INSERT INTO empresas (razao_social, cnpj, plano) VALUES (?, ?, ?)"
      )
      .run(razao_social, cnpj || null, plano);

    const empresaId = infoEmpresa.lastInsertRowid;
    const senhaHash = bcrypt.hashSync(admin_senha, 10);

    db.prepare(
      `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role)
       VALUES (?, ?, ?, ?, 'empresa_admin')`
    ).run(empresaId, admin_nome, admin_email, senhaHash);

    return empresaId;
  });

  try {
    const empresaId = criarTudo();
    const empresa = db
      .prepare("SELECT * FROM empresas WHERE id = ?")
      .get(empresaId);
    res.status(201).json(empresa);
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res
        .status(409)
        .json({ erro: "Ja existe empresa ou usuario com esses dados (CNPJ/email)." });
    }
    res.status(500).json({ erro: "Erro ao criar empresa." });
  }
});

// PATCH /api/empresas/:id -> ex.: suspender/cancelar/mudar de plano
router.patch("/:id", (req, res) => {
  const { plano, status } = req.body || {};
  const empresa = db
    .prepare("SELECT * FROM empresas WHERE id = ?")
    .get(req.params.id);

  if (!empresa) return res.status(404).json({ erro: "Empresa nao encontrada." });

  db.prepare("UPDATE empresas SET plano = ?, status = ? WHERE id = ?").run(
    plano || empresa.plano,
    status || empresa.status,
    empresa.id
  );

  res.json(db.prepare("SELECT * FROM empresas WHERE id = ?").get(empresa.id));
});

module.exports = router;
