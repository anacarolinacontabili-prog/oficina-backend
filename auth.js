const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { gerarToken } = require("../auth");

const router = express.Router();

// POST /api/login
// Todo mundo entra por aqui: superadmin e usuarios das empresas clientes.
// O que muda e o "role" e o "empresa_id" guardados dentro do token gerado.
router.post("/login", (req, res) => {
  const { email, senha } = req.body || {};

  if (!email || !senha) {
    return res.status(400).json({ erro: "Informe email e senha." });
  }

  const usuario = db
    .prepare("SELECT * FROM usuarios WHERE email = ? AND ativo = 1")
    .get(email);

  if (!usuario) {
    return res.status(401).json({ erro: "Email ou senha invalidos." });
  }

  const senhaOk = bcrypt.compareSync(senha, usuario.senha_hash);
  if (!senhaOk) {
    return res.status(401).json({ erro: "Email ou senha invalidos." });
  }

  const token = gerarToken(usuario);

  res.json({
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      empresa_id: usuario.empresa_id,
    },
  });
});

module.exports = router;
