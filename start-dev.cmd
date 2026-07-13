@echo off
cd /d "%~dp0"
start "El Polvorin API" cmd /k npm.cmd run api
start "El Polvorin Web" cmd /k npm.cmd run dev:client
