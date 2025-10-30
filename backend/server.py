from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone
from google.cloud import texttospeech


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# OpenAI client with Emergent proxy
emergent_llm_key = os.environ.get('EMERGENT_LLM_KEY')
if emergent_llm_key and emergent_llm_key.startswith('sk-emergent-'):
    # Use Emergent proxy for universal key
    openai_client = AsyncOpenAI(
        api_key=emergent_llm_key,
        base_url="https://integrations.emergentagent.com/llm/v1"
    )
else:
    # Use standard OpenAI
    openai_client = AsyncOpenAI(api_key=emergent_llm_key)

# Create audio directory if it doesn't exist
AUDIO_DIR = ROOT_DIR / 'audio_files'
AUDIO_DIR.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class GenerateSpeechRequest(BaseModel):
    text: str
    voice: str = 'alloy'
    speed: float = 1.0

class GenerateSpeechResponse(BaseModel):
    audio_url: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

@api_router.post("/generate-speech", response_model=GenerateSpeechResponse)
async def generate_speech(request: GenerateSpeechRequest):
    try:
        # Generate speech using OpenAI TTS
        response = await openai_client.audio.speech.create(
            model="tts-1-hd",  # High quality model
            voice=request.voice,
            input=request.text,
            speed=request.speed
        )
        
        # Generate unique filename
        audio_filename = f"{uuid.uuid4()}.mp3"
        audio_path = AUDIO_DIR / audio_filename
        
        # Save audio file
        audio_path.write_bytes(response.content)
        
        # Return URL to access the audio file
        audio_url = f"/api/audio/{audio_filename}"
        
        return GenerateSpeechResponse(audio_url=audio_url)
        
    except Exception as e:
        logger.error(f"Error generating speech: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generando audio: {str(e)}")

@api_router.get("/audio/{filename}")
async def get_audio_file(filename: str):
    audio_path = AUDIO_DIR / filename
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Archivo de audio no encontrado")
    return FileResponse(audio_path, media_type="audio/mpeg")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()