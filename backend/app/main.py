from fastapi import FastAPI
from app.routes.auth import router as auth_router
from app.routes.orders import router as orders_router
from app.routes.products import router as products_router

app = FastAPI(title="Harbour Coffee API")
app.include_router(auth_router)
app.include_router(orders_router)
app.include_router(products_router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
