from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import os
from dotenv import load_dotenv
from ai_service import AIService

# Load environment variables
load_dotenv()

app = FastAPI(title="AI Chat Assistant", version="1.0.0")

# Add CORS middleware for browser extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your extension's origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AI service
ai_service = AIService()

class SuggestionRequest(BaseModel):
    message: str
    tone: str
    context: Optional[List[str]] = None

class SuggestionResponse(BaseModel):
    suggestion: str
    tone: str

@app.get("/")
async def root():
    return {"message": "AI Chat Assistant API"}

@app.post("/suggest", response_model=SuggestionResponse)
async def get_suggestion(request: SuggestionRequest):
    try:
        # Get AI suggestion (ephemeral processing)
        suggestion = await ai_service.generate_suggestion(
            message=request.message,
            tone=request.tone,
            context=request.context
        )
        
        return SuggestionResponse(
            suggestion=suggestion,
            tone=request.tone
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 