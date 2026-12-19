@echo off
rem Double-click to install TVShield Cover on an LG TV that has Developer Mode turned on.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-to-tv.ps1" %*
echo.
pause
