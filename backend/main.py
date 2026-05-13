from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import sqlite3
import json
from datetime import date
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from fastapi.responses import StreamingResponse
import io

app = FastAPI(title="Project Planner API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "projects.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            created_at TEXT DEFAULT (date('now'))
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            description TEXT,
            start_date TEXT,
            end_date TEXT,
            duration INTEGER DEFAULT 1,
            progress INTEGER DEFAULT 0,
            priority TEXT DEFAULT 'Medium',
            status TEXT DEFAULT 'Not Started',
            assignee TEXT,
            parent_id INTEGER,
            dependencies TEXT DEFAULT '[]',
            color TEXT DEFAULT '#4A90D9',
            sort_order INTEGER DEFAULT 0,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        )
    """)
    conn.commit()
    conn.close()


init_db()


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class ProjectUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]


class TaskCreate(BaseModel):
    project_id: int
    name: str
    description: Optional[str] = ""
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration: Optional[int] = 1
    progress: Optional[int] = 0
    priority: Optional[str] = "Medium"
    status: Optional[str] = "Not Started"
    assignee: Optional[str] = ""
    parent_id: Optional[int] = None
    dependencies: Optional[List[int]] = []
    color: Optional[str] = "#4A90D9"
    sort_order: Optional[int] = 0


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration: Optional[int] = None
    progress: Optional[int] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assignee: Optional[str] = None
    parent_id: Optional[int] = None
    dependencies: Optional[List[int]] = None
    color: Optional[str] = None
    sort_order: Optional[int] = None


# --- Projects ---

@app.get("/projects")
def list_projects():
    conn = get_db()
    rows = conn.execute("SELECT * FROM projects ORDER BY id DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/projects", status_code=201)
def create_project(data: ProjectCreate):
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO projects (name, description) VALUES (?, ?)",
        (data.name, data.description)
    )
    conn.commit()
    project_id = cur.lastrowid
    row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    conn.close()
    return dict(row)


@app.get("/projects/{project_id}")
def get_project(project_id: int):
    conn = get_db()
    row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return dict(row)


@app.put("/projects/{project_id}")
def update_project(project_id: int, data: ProjectUpdate):
    conn = get_db()
    row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")
    updates = {k: v for k, v in data.dict().items() if v is not None}
    if updates:
        set_clause = ", ".join(f"{k}=?" for k in updates)
        conn.execute(f"UPDATE projects SET {set_clause} WHERE id=?", (*updates.values(), project_id))
        conn.commit()
    row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    conn.close()
    return dict(row)


@app.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int):
    conn = get_db()
    conn.execute("DELETE FROM projects WHERE id=?", (project_id,))
    conn.commit()
    conn.close()


# --- Tasks ---

@app.get("/projects/{project_id}/tasks")
def list_tasks(project_id: int):
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM tasks WHERE project_id=? ORDER BY sort_order, id",
        (project_id,)
    ).fetchall()
    conn.close()
    tasks = []
    for r in rows:
        t = dict(r)
        t["dependencies"] = json.loads(t["dependencies"] or "[]")
        tasks.append(t)
    return tasks


@app.post("/projects/{project_id}/tasks", status_code=201)
def create_task(project_id: int, data: TaskCreate):
    conn = get_db()
    cur = conn.execute(
        """INSERT INTO tasks (project_id, name, description, start_date, end_date,
           duration, progress, priority, status, assignee, parent_id, dependencies, color, sort_order)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (project_id, data.name, data.description, data.start_date, data.end_date,
         data.duration, data.progress, data.priority, data.status, data.assignee,
         data.parent_id, json.dumps(data.dependencies), data.color, data.sort_order)
    )
    conn.commit()
    row = conn.execute("SELECT * FROM tasks WHERE id=?", (cur.lastrowid,)).fetchone()
    conn.close()
    t = dict(row)
    t["dependencies"] = json.loads(t["dependencies"] or "[]")
    return t


@app.put("/tasks/{task_id}")
def update_task(task_id: int, data: TaskUpdate):
    conn = get_db()
    row = conn.execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found")
    updates = {k: v for k, v in data.dict().items() if v is not None}
    if "dependencies" in updates:
        updates["dependencies"] = json.dumps(updates["dependencies"])
    if updates:
        set_clause = ", ".join(f"{k}=?" for k in updates)
        conn.execute(f"UPDATE tasks SET {set_clause} WHERE id=?", (*updates.values(), task_id))
        conn.commit()
    row = conn.execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()
    conn.close()
    t = dict(row)
    t["dependencies"] = json.loads(t["dependencies"] or "[]")
    return t


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    conn = get_db()
    conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
    conn.commit()
    conn.close()


# --- Excel Export ---

@app.get("/projects/{project_id}/export")
def export_project(project_id: int):
    conn = get_db()
    project = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    if not project:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")
    tasks_rows = conn.execute(
        "SELECT * FROM tasks WHERE project_id=? ORDER BY sort_order, id", (project_id,)
    ).fetchall()
    conn.close()

    tasks = []
    for r in tasks_rows:
        t = dict(r)
        t["dependencies"] = json.loads(t["dependencies"] or "[]")
        tasks.append(t)

    wb = Workbook()
    ws = wb.active
    ws.title = "Project Plan"

    # Header styles
    header_fill = PatternFill("solid", fgColor="1F4E79")
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_alignment = Alignment(horizontal="center", vertical="center")
    thin = Side(border_style="thin", color="AAAAAA")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    # Project info
    ws.merge_cells("A1:K1")
    ws["A1"] = f"Projeto: {project['name']}"
    ws["A1"].font = Font(bold=True, size=14, color="1F4E79")
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[1].height = 30

    if project["description"]:
        ws.merge_cells("A2:K2")
        ws["A2"] = project["description"]
        ws["A2"].font = Font(italic=True, size=10, color="555555")
        ws.row_dimensions[2].height = 18

    headers = ["#", "Tarefa", "Responsável", "Início", "Fim", "Duração (dias)",
               "Progresso (%)", "Prioridade", "Status", "Dependências", "Descrição"]
    header_row = 4
    ws.row_dimensions[header_row].height = 22

    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=header_row, column=col, value=h)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = header_alignment
        cell.border = border

    # Priority colors
    priority_colors = {"High": "FF4444", "Medium": "FFA500", "Low": "44BB44"}
    status_colors = {
        "Not Started": "CCCCCC", "In Progress": "4A90D9",
        "Completed": "44BB44", "On Hold": "FFA500", "Cancelled": "FF4444"
    }

    for i, task in enumerate(tasks, 1):
        r = header_row + i
        ws.row_dimensions[r].height = 20
        indent = "  " * (1 if task["parent_id"] else 0)
        deps_str = ", ".join(str(d) for d in task["dependencies"]) if task["dependencies"] else ""

        row_data = [
            i,
            indent + task["name"],
            task.get("assignee", ""),
            task.get("start_date", ""),
            task.get("end_date", ""),
            task.get("duration", ""),
            task.get("progress", 0),
            task.get("priority", ""),
            task.get("status", ""),
            deps_str,
            task.get("description", ""),
        ]

        for col, val in enumerate(row_data, 1):
            cell = ws.cell(row=r, column=col, value=val)
            cell.border = border
            cell.alignment = Alignment(vertical="center")
            if col == 7:  # progress
                cell.alignment = Alignment(horizontal="center", vertical="center")
            if col == 8:  # priority
                color = priority_colors.get(task.get("priority", ""), "FFFFFF")
                cell.fill = PatternFill("solid", fgColor=color)
                cell.font = Font(bold=True, color="FFFFFF")
                cell.alignment = Alignment(horizontal="center", vertical="center")
            if col == 9:  # status
                color = status_colors.get(task.get("status", ""), "FFFFFF")
                cell.fill = PatternFill("solid", fgColor=color)
                cell.font = Font(bold=True, color="FFFFFF")
                cell.alignment = Alignment(horizontal="center", vertical="center")
            # Zebra rows
            if i % 2 == 0 and col not in (8, 9):
                cell.fill = PatternFill("solid", fgColor="F0F4FA")

    # Column widths
    col_widths = [5, 35, 18, 14, 14, 16, 14, 12, 16, 16, 40]
    for col, width in enumerate(col_widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width

    # --- Gantt sheet ---
    wg = wb.create_sheet("Gantt")
    wg["A1"] = "Gantt Chart"
    wg["A1"].font = Font(bold=True, size=14, color="1F4E79")
    wg.merge_cells("A1:Z1")

    gantt_headers = ["#", "Tarefa", "Início", "Fim", "Duração"]
    for col, h in enumerate(gantt_headers, 1):
        cell = wg.cell(row=3, column=col, value=h)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = header_alignment
        cell.border = border

    # Find date range
    from datetime import datetime, timedelta
    start_dates = [datetime.strptime(t["start_date"], "%Y-%m-%d") for t in tasks if t.get("start_date")]
    end_dates = [datetime.strptime(t["end_date"], "%Y-%m-%d") for t in tasks if t.get("end_date")]

    if start_dates and end_dates:
        min_date = min(start_dates)
        max_date = max(end_dates)
        total_days = (max_date - min_date).days + 1

        # Day headers (up to 90 days for readability)
        day_limit = min(total_days, 90)
        for d in range(day_limit):
            day = min_date + timedelta(days=d)
            col = 6 + d
            cell = wg.cell(row=3, column=col, value=day.strftime("%d/%m"))
            cell.fill = PatternFill("solid", fgColor="2E75B6")
            cell.font = Font(bold=True, color="FFFFFF", size=8)
            cell.alignment = Alignment(horizontal="center")
            wg.column_dimensions[get_column_letter(col)].width = 3.5

        for i, task in enumerate(tasks, 1):
            r = 3 + i
            wg.row_dimensions[r].height = 18
            wg.cell(row=r, column=1, value=i).border = border
            cell_name = wg.cell(row=r, column=2, value=task["name"])
            cell_name.border = border
            if task["parent_id"]:
                cell_name.font = Font(italic=True, size=9)
            wg.cell(row=r, column=3, value=task.get("start_date", "")).border = border
            wg.cell(row=r, column=4, value=task.get("end_date", "")).border = border
            wg.cell(row=r, column=5, value=task.get("duration", "")).border = border

            if task.get("start_date") and task.get("end_date"):
                ts = datetime.strptime(task["start_date"], "%Y-%m-%d")
                te = datetime.strptime(task["end_date"], "%Y-%m-%d")
                start_col = (ts - min_date).days
                end_col = (te - min_date).days
                bar_color = task.get("color", "4A90D9").lstrip("#")
                for d in range(start_col, min(end_col + 1, day_limit)):
                    col = 6 + d
                    bar_cell = wg.cell(row=r, column=col)
                    bar_cell.fill = PatternFill("solid", fgColor=bar_color)
                    bar_cell.border = border

        wg.column_dimensions["A"].width = 5
        wg.column_dimensions["B"].width = 30
        wg.column_dimensions["C"].width = 12
        wg.column_dimensions["D"].width = 12
        wg.column_dimensions["E"].width = 10

    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)

    filename = f"projeto_{project['name'].replace(' ', '_')}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
