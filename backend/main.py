from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

root = Path(__file__).resolve().parents[1]
app = FastAPI()


@app.get('/api/health')
def health():
    return {'status': 'ok'}


@app.get('/', include_in_schema=False)
def home():
    return FileResponse(root / 'index.html')


app.mount('/src', StaticFiles(directory=root / 'src'), name='frontend-assets')
