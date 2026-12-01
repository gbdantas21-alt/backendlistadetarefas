
import express from "express";
import cors from "cors";
import pg from "pg";

const { Pool } = pg;
const app = express();

// ==========================================
// 1. CONFIGURAÇÃO DO CORS
// ==========================================

const corsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// ==========================================
// 2. MIDDLEWARE
// ==========================================

app.use(express.json());

// ==========================================
// 3. CONEXÃO COM SUPABASE POSTGRESQL
// ==========================================

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// ==========================================
// 4. ROTA PRINCIPAL
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Backend da Lista de Tarefas funcionando!",
    status: "online",
  });
});

// ==========================================
// 5. TESTE DA API
// ==========================================

app.get("/api", (req, res) => {
  res.status(200).json({
    message: "API da Lista de Tarefas funcionando!",
    status: "online",
  });
});

// ==========================================
// 6. LISTAR TODAS AS TAREFAS
// GET /api/tasks
// ==========================================

app.get("/api/tasks", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM public.tasks ORDER BY created_at DESC"
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao listar tarefas:", error.message);

    res.status(500).json({
      error: "Erro ao buscar tarefas.",
    });
  }
});

// ==========================================
// 7. CRIAR TAREFA
// POST /api/tasks
// ==========================================

app.post("/api/tasks", async (req, res) => {
  try {
    const { title, description } = req.body;

    if (typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({
        error: "O título da tarefa é obrigatório.",
      });
    }

    const result = await pool.query(
      `INSERT INTO public.tasks (title, description)
       VALUES ($1, $2)
       RETURNING *`,
      [title.trim(), description || ""]
    );

    res.status(201).json({
      message: "Tarefa criada com sucesso!",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao criar tarefa:", error.message);

    res.status(500).json({
      error: "Erro ao criar tarefa.",
    });
  }
});

// ==========================================
// 8. EDITAR TAREFA
// PUT /api/tasks/:id
// ==========================================

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;

    if (typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({
        error: "O título da tarefa é obrigatório.",
      });
    }

    const result = await pool.query(
      `UPDATE public.tasks
       SET title = $1,
           description = $2
       WHERE id = $3
       RETURNING *`,
      [title.trim(), description || "", id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Tarefa não encontrada.",
      });
    }

    res.status(200).json({
      message: "Tarefa atualizada com sucesso!",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao editar tarefa:", error.message);

    res.status(500).json({
      error: "Erro ao editar tarefa.",
    });
  }
});

// ==========================================
// 9. CONCLUIR / REABRIR TAREFA
// PATCH /api/tasks/:id/complete
// ==========================================

app.patch("/api/tasks/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE public.tasks
       SET completed = NOT completed
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Tarefa não encontrada.",
      });
    }

    res.status(200).json({
      message: "Status da tarefa atualizado com sucesso!",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao atualizar tarefa:", error.message);

    res.status(500).json({
      error: "Erro ao atualizar status da tarefa.",
    });
  }
});

// ==========================================
// 10. EXCLUIR TAREFA
// DELETE /api/tasks/:id
// ==========================================

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM public.tasks WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Tarefa não encontrada.",
      });
    }

    res.status(200).json({
      message: "Tarefa excluída com sucesso!",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao excluir tarefa:", error.message);

    res.status(500).json({
      error: "Erro ao excluir tarefa.",
    });
  }
});

// ==========================================
// 11. ROTA NÃO ENCONTRADA
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    error: "Rota não encontrada.",
  });
});

// ==========================================
// 12. EXPORTAÇÃO PARA VERCEL
// ==========================================

export default app;
