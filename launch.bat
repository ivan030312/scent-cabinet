@echo off
title Scent Cabinet (Local)
cd /d "%~dp0"
echo Starting Scent Cabinet at http://127.0.0.1:5175 ...
start "" "http://127.0.0.1:5175"
npm run dev
