# Forum FastAPI Backend

FastAPI version of the forum API. It currently runs alongside the existing Spring Boot backend and uses in-memory seed data so you can test the frontend/API shape quickly.

## Run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 9000 --reload
```

Open:

- API: http://localhost:9000
- Docs: http://localhost:9000/docs
- Health: http://localhost:9000/health

## Seed Login

- Email: `admin@forum.com`
- Password: `Admin@123`
