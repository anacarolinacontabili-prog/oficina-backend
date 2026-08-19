// Roda uma unica vez para criar o SEU usuario superadmin (dono do sistema).
// Uso: npm run seed

require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./db");

const email = process.env.SUPERADMIN_EMAIL;
const senha = process.env.SUPERADMIN_SENHA;

if (!email || !senha) {
  console.error(
    "Defina SUPERADMIN_EMAIL e SUPERADMIN_SENHA no arquivo .env antes de rodar o seed."
  );
  process.exit(1);
}

const existente = db.prepare("SELECT id FROM usuarios WHERE email = ?").get(email);

if (existente) {
  console.log("Superadmin ja existe. Nada a fazer.");
  process.exit(0);
}

const senhaHash = bcrypt.hashSync(senha, 10);

db.prepare(
  `INSERT INTO usuarios (empresa_id, nome, email, senha_hash, role)
   VALUES (NULL, 'Administrador do Sistema', ?, ?, 'superadmin')`
).run(email, senhaHash);

console.log("Superadmin criado com sucesso:", email);
