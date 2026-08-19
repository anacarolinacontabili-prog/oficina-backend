// Banco de dados do sistema.
//
// Usamos SQLite (via better-sqlite3) para o ambiente de desenvolvimento e testes,
// porque nao exige instalar nenhum servidor de banco separado.
//
// Quando for para producao com varias empresas de verdade, o recomendado e trocar
// para PostgreSQL (ex.: Railway, Render, Supabase). A estrutura das tabelas abaixo
// (nomes de colunas, relacionamentos) e a mesma; so muda a lib de conexao.

const path = require("node:path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "database.sqlite");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ---------------------------------------------------------------------------
// ESQUEMA MULTI-EMPRESA (multi-tenant)
//
// Ideia central: TODA tabela que guarda dados de uma empresa cliente tem uma
// coluna "empresa_id". As rotas da API sempre filtram por esse "empresa_id",
// usando o valor que vem do token de login do usuario (nunca um valor enviado
// livremente pelo front-end). Isso garante que a Empresa A jamais consiga ver
// ou alterar dados da Empresa B.
// ---------------------------------------------------------------------------

db.exec(`
  -- Empresas clientes (os "tenants" / quem compra o sistema de voce)
  CREATE TABLE IF NOT EXISTS empresas (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    razao_social  TEXT NOT NULL,
    cnpj          TEXT UNIQUE,
    plano         TEXT NOT NULL DEFAULT 'basico',   -- basico | profissional | enterprise
    status        TEXT NOT NULL DEFAULT 'ativo',    -- ativo | suspenso | cancelado
    criado_em     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Usuarios do sistema.
  -- role = 'superadmin'   -> voce; enxerga e administra TODAS as empresas e o sistema em si
  -- role = 'empresa_admin'-> dono/gestor da empresa cliente; so enxerga a propria empresa
  -- role = 'empresa_user' -> funcionario da empresa cliente; acesso operacional limitado
  CREATE TABLE IF NOT EXISTS usuarios (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id    INTEGER REFERENCES empresas(id) ON DELETE CASCADE,
    nome          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    senha_hash    TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'empresa_user',
    ativo         INTEGER NOT NULL DEFAULT 1,
    criado_em     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Clientes finais de cada empresa (pessoas que devem / sao cobradas)
  CREATE TABLE IF NOT EXISTS clientes (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id    INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nome          TEXT NOT NULL,
    documento     TEXT,
    telefone      TEXT,
    email         TEXT,
    criado_em     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Dividas / cobrancas de cada cliente
  CREATE TABLE IF NOT EXISTS dividas (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id    INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    cliente_id    INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    valor_original REAL NOT NULL,
    vencimento    TEXT,
    status        TEXT NOT NULL DEFAULT 'pendente', -- pendente | negociada | paga | cancelada
    criado_em     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_usuarios_empresa   ON usuarios(empresa_id);
  CREATE INDEX IF NOT EXISTS idx_clientes_empresa    ON clientes(empresa_id);
  CREATE INDEX IF NOT EXISTS idx_dividas_empresa      ON dividas(empresa_id);
`);

module.exports = db;
