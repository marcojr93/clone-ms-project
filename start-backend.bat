@echo off
echo ============================================
echo   Project Planner - Iniciando Backend...
echo ============================================

cd /d "%~dp0backend"

where python >nul 2>&1
if errorlevel 1 (
    echo ERRO: Python nao encontrado. Instale o Python 3.9+
    pause
    exit /b 1
)

if not exist "venv" (
    echo Criando ambiente virtual...
    python -m venv venv
)

call venv\Scripts\activate.bat

echo Instalando dependencias...
pip install -r requirements.txt -q

echo.
echo Backend rodando em http://localhost:8000
echo Documentacao: http://localhost:8000/docs
echo.
uvicorn main:app --reload --host 0.0.0.0 --port 8000
