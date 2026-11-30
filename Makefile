.PHONY: setup render preview check

# Pierwsze uruchomienie lub odtworzenie środowiska po skopiowaniu projektu.
setup:
	python3 -m venv .venv
	.venv/bin/python -m pip install -r requirements.txt

render:
	quarto render

preview:
	quarto preview

check:
	QUARTO_PYTHON="$(CURDIR)/.venv/bin/python" quarto check jupyter
