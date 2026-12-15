"""Entrada da API na Vercel: só importa o app de backend/main.py."""
import sys
from pathlib import Path

# Deixa a pasta backend/ visível para os imports (main, banco).
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from main import app  # noqa: E402,F401
