import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Any
from recommender import recommend_schemes

app = FastAPI(title="AI Scheme Recommender API", version="2.0.0")

class FarmerProfile(BaseModel):
    id: Optional[int] = None
    name: Optional[str] = None
    state: str
    district: Optional[str] = None
    village: Optional[str] = None
    crop_type: Optional[str] = None
    land_size: Optional[float] = None
    annual_income: Optional[float] = None
    category: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    weather: Optional[Any] = None
    date: Optional[str] = None

    class Config:
        extra = "allow"

class Scheme(BaseModel):
    id: int
    title: str
    short_title: Optional[str] = None
    description: Optional[str] = None
    ministry: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    tags_array: Optional[Any] = None
    beneficiary_states: Optional[str] = None
    beneficiary_states_array: Optional[Any] = None
    level: Optional[str] = None
    scheme_for: Optional[str] = None
    slug: Optional[str] = None
    source_url: Optional[str] = None

    class Config:
        extra = "allow"

class RecommendationRequest(BaseModel):
    farmer: FarmerProfile
    schemes: List[Scheme]
    top_k: Optional[int] = 10

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "Hyperlocal AI Recommender v2"}

@app.post("/recommend")
def get_recommendations(request: RecommendationRequest):
    try:
        recommendations = recommend_schemes(
            request.farmer.model_dump() if hasattr(request.farmer, "model_dump") else request.farmer.dict(),
            [s.model_dump() if hasattr(s, "model_dump") else s.dict() for s in request.schemes],
            top_k=request.top_k
        )
        return {"recommendations": recommendations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
