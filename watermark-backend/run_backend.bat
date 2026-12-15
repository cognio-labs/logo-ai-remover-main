@echo off
cd /d "%~dp0"
rem Local development only: lets a loopback client use the worker without signing in.
rem billing_access.py ignores this for any non-loopback or proxied request. Never set it in production.
set BELLIX_ALLOW_LOCAL_GUEST=1
if exist .venv\Scripts\python.exe (
    .venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 5000 %*
) else (
    python -m uvicorn main:app --host 0.0.0.0 --port 5000 %*
)
