import { useState, useRef } from 'react';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Card } from '../components/ui/card';
import { Slider } from '../components/ui/slider';
import { Volume2, Download, Loader2 } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Home = () => {
  const [text, setText] = useState('');
  const [voice, setVoice] = useState('alloy');
  const [speed, setSpeed] = useState([1.0]);
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const audioRef = useRef(null);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast({
        title: 'Error',
        description: 'Por favor escribe algo de texto',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/generate-speech`, {
        text: text,
        voice: voice,
        speed: speed[0]
      });
      
      setAudioUrl(`${BACKEND_URL}${response.data.audio_url}`);
      
      toast({
        title: 'Audio generado',
        description: 'Tu audio está listo para reproducir',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'No se pudo generar el audio',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = () => {
    if (audioRef.current) {
      audioRef.current.play();
    }
  };

  const handleDownload = () => {
    if (audioUrl) {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = 'texto-a-voz.mp3';
      link.click();
    }
  };

  const characterCount = text.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-slate-900 mb-4">
            Convertidor de Texto a Voz
          </h1>
          <p className="text-slate-600 text-lg">
            Convierte tu texto en audio de alta calidad sin límites
          </p>
        </div>

        {/* Main Card */}
        <Card className="p-8 shadow-lg border-slate-200">
          {/* Text Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Texto a convertir
            </label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escribe o pega tu texto aquí... Sin límite de caracteres"
              className="min-h-[200px] text-base resize-y"
            />
            <div className="mt-2 text-sm text-slate-500">
              {characterCount} caracteres
            </div>
          </div>

          {/* Voice Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Seleccionar Voz
              </label>
              <Select value={voice} onValueChange={setVoice}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alloy">Alloy (Neutral)</SelectItem>
                  <SelectItem value="echo">Echo (Masculina)</SelectItem>
                  <SelectItem value="fable">Fable (Británica)</SelectItem>
                  <SelectItem value="onyx">Onyx (Profunda)</SelectItem>
                  <SelectItem value="nova">Nova (Femenina)</SelectItem>
                  <SelectItem value="shimmer">Shimmer (Suave)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Speed Control */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Velocidad: {speed[0].toFixed(1)}x
              </label>
              <Slider
                value={speed}
                onValueChange={setSpeed}
                min={0.25}
                max={4.0}
                step={0.25}
                className="mt-2"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>Lento (0.25x)</span>
                <span>Rápido (4.0x)</span>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={loading || !text.trim()}
            className="w-full h-12 text-base font-medium mb-4"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Generando audio...
              </>
            ) : (
              <>
                <Volume2 className="mr-2 h-5 w-5" />
                Generar Audio
              </>
            )}
          </Button>

          {/* Audio Player and Download */}
          {audioUrl && (
            <div className="mt-6 p-6 bg-slate-50 rounded-lg border border-slate-200">
              <audio ref={audioRef} src={audioUrl} controls className="w-full mb-4" />
              
              <div className="flex gap-3">
                <Button onClick={handlePlay} variant="outline" className="flex-1">
                  <Volume2 className="mr-2 h-4 w-4" />
                  Reproducir
                </Button>
                <Button onClick={handleDownload} variant="outline" className="flex-1">
                  <Download className="mr-2 h-4 w-4" />
                  Descargar MP3
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Footer Info */}
        <div className="mt-8 text-center text-sm text-slate-500">
          <p>Audio generado con tecnología de OpenAI TTS</p>
          <p className="mt-2">Sin límite de caracteres • Alta calidad • Múltiples voces</p>
        </div>
      </div>
    </div>
  );
};

export default Home;