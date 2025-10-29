# API Contracts - Convertidor de Texto a Voz

## A) API Endpoints

### POST /api/generate-speech
**Descripción**: Genera audio a partir de texto usando OpenAI TTS
**Request Body**:
```json
{
  "text": "string (sin límite de caracteres)",
  "voice": "alloy | echo | fable | onyx | nova | shimmer",
  "speed": "float (0.25 - 4.0)"
}
```
**Response**:
```json
{
  "audio_url": "string (URL del archivo de audio generado)"
}
```

## B) Mock Data a Reemplazar

**Archivo**: `/app/frontend/src/utils/mock.js`
- Función `mockGenerateSpeech`: Actualmente retorna audio mock en base64
- **Será reemplazado** con llamada real a `/api/generate-speech`

**Archivo**: `/app/frontend/src/pages/Home.jsx`
- Línea del import de mock será removida
- Se agregará llamada axios al endpoint real del backend

## C) Backend Implementation

### Componentes a implementar:
1. **Instalar emergentintegrations**: Librería para usar Emergent LLM key con OpenAI
2. **Agregar EMERGENT_LLM_KEY** al archivo `/app/backend/.env`
3. **Crear endpoint** `/api/generate-speech` en FastAPI
4. **Usar OpenAI TTS API** con modelo `tts-1-hd` (alta calidad)
5. **Guardar archivos de audio** en `/app/backend/audio_files/` para servir temporalmente
6. **Retornar URL** del archivo de audio generado

### Tecnología:
- OpenAI TTS API con modelo `tts-1-hd`
- Emergent LLM key para autenticación
- Formato de salida: MP3
- Sin límite de caracteres en el texto

## D) Frontend & Backend Integration

### Cambios en Frontend:
1. **Eliminar** import de `mock.js`
2. **Agregar** función API call con axios:
```javascript
const response = await axios.post(`${API}/generate-speech`, {
  text: text,
  voice: voice,
  speed: speed[0]
});
setAudioUrl(response.data.audio_url);
```

### Flow completo:
1. Usuario escribe texto (sin límite)
2. Selecciona voz y velocidad
3. Click en "Generar Audio"
4. Frontend envía POST a `/api/generate-speech`
5. Backend llama a OpenAI TTS API
6. Backend guarda archivo MP3 y retorna URL
7. Frontend muestra reproductor y botón de descarga
