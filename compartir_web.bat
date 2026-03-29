@echo off
title VeloPay - Tunel en Linea
echo =======================================================
echo     ABRIENDO TU PROYECTO HACIA TODO INTERNET
echo =======================================================
echo.
echo Los servidores de LocalTunnel se encuentran bloqueados o caidos hoy.
echo Usando un servicio alternativo (localhost.run) que ya viene 
echo integrado en Windows 10/11 sin necesidad de instalar nada.
echo.
echo =======================================================
echo 1. Espera a que termine de cargar.
echo 2. Busca y COPIA la linea que dira algo como:
echo    "tunneled with tls terminating, https://..."
echo 3. Ese es el enlace que cualquiera podra usar.
echo =======================================================
echo.
echo Creando tunel seguro... (Presiona Ctrl+C para cerrarlo)
echo.
ssh -o StrictHostKeyChecking=no -R 80:localhost:8081 nokey@localhost.run
pause
