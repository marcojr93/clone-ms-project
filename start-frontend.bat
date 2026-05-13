@echo off
echo ============================================
echo   Project Planner - Iniciando Frontend...
echo ============================================

cd /d "%~dp0frontend"

where node >nul 2>&1
if errorlevel 1 (
    echo ERRO: Node.js nao encontrado. Instale o Node.js 18+
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Instalando dependencias npm...
    npm install
)

echo.
echo Frontend rodando em http://localhost:3000
echo.
npm start
