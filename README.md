# Project Planner — MS Project Clone

Ferramenta local de planejamento de projetos com Gantt, exportação para Excel, similar ao MS Project.

## Stack
- **Backend**: Python 3.9+ · FastAPI · SQLite · openpyxl
- **Frontend**: React 18 · Material UI 5 · Axios · Day.js

## Estrutura
```
ms-project-clone/
├── backend/
│   ├── main.py            # API FastAPI
│   ├── requirements.txt
│   └── projects.db        # gerado automaticamente
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── api.js
│   │   └── components/
│   │       ├── ProjectView.js
│   │       ├── TaskTable.js
│   │       ├── GanttChart.js
│   │       ├── TaskDialog.js
│   │       └── ProjectDialog.js
│   └── package.json
├── start-backend.bat
├── start-frontend.bat
└── README.md
```

## Como Rodar

### Pré-requisitos
- Python 3.9+
- Node.js 18+

### 1. Backend (Terminal 1)
```bash
start-backend.bat
# ou manualmente:
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### 2. Frontend (Terminal 2)
```bash
start-frontend.bat
# ou manualmente:
cd frontend
npm install
npm start
```

Acesse: **http://localhost:3000**

API Docs: **http://localhost:8000/docs**

## Funcionalidades

| Feature | Descrição |
|---------|-----------|
| Projetos | Criar, editar, excluir múltiplos projetos |
| Tarefas | Nome, responsável, datas, prioridade, status, cor, subtarefas |
| Dependências | Vincule tarefas umas às outras |
| Progresso | Slider interativo de 0–100% na tabela |
| Gantt | Visualização de barras com hoje marcado, fins de semana sombreados |
| Export Excel | Planilha "Project Plan" + aba "Gantt" colorida com `.xlsx` |

## Export Excel
O botão **Excel** na barra do projeto exporta:
- **Aba 1 – Project Plan**: tabela com todas as tarefas, cores por prioridade/status
- **Aba 2 – Gantt**: gráfico de barras visual diretamente no Excel
