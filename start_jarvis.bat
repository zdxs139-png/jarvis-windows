@echo off
echo ====================================
echo   J.A.R.V.I.S. Windows Launcher
echo ====================================
echo.

cd /d "%~dp0"

:: .env 파일 없으면 안내
if not exist ".env" (
    echo [오류] .env 파일이 없습니다.
    echo .env.example 을 복사해서 .env 로 만들고 API 키를 입력하세요.
    pause
    exit /b
)

:: 터미널 1: 백엔드 서버
start "JARVIS Backend" cmd /k "cd /d %~dp0 && python server.py"

:: 잠시 대기
timeout /t 3 /nobreak >nul

:: 터미널 2: 프론트엔드
start "JARVIS Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo 서버 시작 중... 잠시 기다려 주세요.
timeout /t 5 /nobreak >nul

:: Chrome으로 열기
start chrome "http://localhost:5173"
echo.
echo JARVIS 실행됨! Chrome에서 http://localhost:5173 접속
pause
