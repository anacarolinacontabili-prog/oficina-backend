# Backend Multi-Empresa — Etapa 1 (Autenticação + Isolamento por Empresa)

Este é o backend inicial do sistema. Ele resolve a base de tudo: login,
controle de quem é você (superadmin) x quem são as empresas clientes, e
isolamento de dados entre elas. Testado e funcionando.

## O que já funciona

- **Login único** (`POST /api/login`) para você e para todas as empresas.
- **Você (superadmin)** cadastra empresas clientes e já cria o usuário
  admin de cada uma (`POST /api/empresas`) — só você tem essa permissão.
- **Cada empresa só enxerga os próprios dados.** Testei criando 2 contas:
  o usuário da "Oficina do Zé" não consegue ver nem listar outras empresas,
  e os clientes que ele cadastra ficam presos à empresa dele.
- Senhas nunca ficam em texto puro (usa hash bcrypt).
- Todo acesso é validado por token (JWT) — sem token, sem acesso.

## Como rodar na sua máquina

```bash
cd backend
npm install
cp .env.example .env
# abra o .env e preencha JWT_SECRET, SUPERADMIN_EMAIL, SUPERADMIN_SENHA
npm run seed      # cria o seu usuário superadmin
npm start         # sobe o servidor em http://localhost:3000
```

## Testando rapidamente

```bash
# 1) login como você (superadmin)
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"SEU_EMAIL","senha":"SUA_SENHA"}'

# guarde o "token" da resposta acima e use nos próximos comandos:

# 2) cadastrar uma empresa cliente
curl -X POST http://localhost:3000/api/empresas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "razao_social": "Oficina do Zé",
    "cnpj": "12345678000199",
    "admin_nome": "Zé",
    "admin_email": "ze@oficina.com",
    "admin_senha": "senha456"
  }'
```

A partir daí, o "Zé" já consegue logar em `/api/login` com o email e senha
que você definiu, e usar `/api/clientes` para cadastrar os clientes dele —
sem nunca ver dados de outra empresa.

## Estrutura de permissões

| role            | pode fazer |
|-----------------|------------|
| `superadmin`    | você — cadastra/edita empresas, planos, tudo |
| `empresa_admin` | dono da empresa cliente — gerencia os próprios clientes e dívidas |
| `empresa_user`  | funcionário da empresa — acesso operacional (já preparado no banco, ainda sem rota própria) |

## Próximas etapas (na ordem combinada)

1. ~~Backend + login multi-empresa~~ ✅ feito aqui
2. **Pagamento real** — integrar gateway (Asaas/Iugu) para gerar boleto/PIX
   de verdade e confirmar pagamento automático via webhook.
3. **Ligar esse backend ao HTML que você já tem** (`oficina_recovery.html`) —
   hoje ele funciona sozinho no navegador; o próximo passo é fazer as telas
   dele chamarem essa API em vez de guardar tudo local.
4. **Deploy definitivo** — subir esse backend em um serviço como Railway
   ou Render, e trocar o SQLite por PostgreSQL (é só trocar a lib de conexão
   em `src/db.js`, o resto do código não muda).

## Importante sobre segurança

- Nunca suba o arquivo `.env` para o GitHub — ele tem suas senhas.
- Troque o `JWT_SECRET` de exemplo por um valor aleatório forte antes de ir
  para produção (gere com `openssl rand -hex 32`).
