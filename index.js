require("dotenv").config();
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const empresasRoutes = require("./routes/empresas");
const clientesRoutes = require("./routes/clientes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true, servico: "oficina-recovery-backend" });
});

app.use("/api", authRoutes);
app.use("/api/empresas", empresasRoutes);
app.use("/api/clientes", clientesRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
