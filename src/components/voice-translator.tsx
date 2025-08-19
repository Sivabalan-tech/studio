"use client";

import { improveTranslationAccuracy, type ImproveTranslationAccuracyOutput } from '@/ai/flows/improve-translation-accuracy';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ArrowRight, Copy, Download, Languages, Loader2, Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

interface CustomSpeechRecognition extends SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
}

const supportedLanguages = [
  { code: 'en-US', name: 'English (US)' },
  { code: 'es-ES', name: 'Spanish (Spain)' },
  { code: 'fr-FR', name: 'French (France)' },
  { code: 'de-DE', name: 'German (Germany)' },
  { code: 'it-IT', name: 'Italian (Italy)' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'ko-KR', name: 'Korean' },
  { code: 'zh-CN', name: 'Chinese (Mandarin)' },
  { code: 'ru-RU', name: 'Russian' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)' },
  { code: 'hi-IN', name: 'Hindi' },
  { code: 'ta-IN', name: 'Tamil' },
];

export default function VoiceTranslator() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [targetLanguage, setTargetLanguage] = useState('ta-IN');

  const recognitionRef = useRef<CustomSpeechRecognition | null>(null);
  const { toast } = useToast();

  const getLanguageName = (code: string) => {
    return supportedLanguages.find(lang => lang.code === code)?.name || code;
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({
        variant: "destructive",
        title: "Browser Not Supported",
        description: "Your browser does not support the Web Speech API. Please try Chrome or Safari.",
      });
      return;
    }

    const recognition = new SpeechRecognition() as CustomSpeechRecognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onend = () => {
      if (isRecording) {
        setIsRecording(false)
      }
    };
    
    recognition.onerror = (event) => {
      toast({
        variant: 'destructive',
        title: 'Speech Recognition Error',
        description: `An error occurred: ${event.error}`,
      });
      if (isRecording) {
        setIsRecording(false);
      }
    };
    
    recognition.onresult = (event) => {
      let final_transcript = '';
      for (let i = 0; i < event.results.length; ++i) {
        final_transcript += event.results[i][0].transcript;
      }
      setTranscript(final_transcript);
    };
    
    recognitionRef.current = recognition;

    return () => {
      recognitionRef.current?.abort();
    }
  }, [language, isRecording, toast]);

  const handleToggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      setTranscript('');
      setRefinedResult(null);
      recognitionRef.current?.start();
    }
  };

  const handleCopy = async (text: string, type: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: `${type} Copied!`,
        description: 'The text has been copied to your clipboard.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Copy Failed',
        description: 'Could not copy text to clipboard.',
      });
    }
  };
  
  const [isRefining, setIsRefining] = useState(false);
  const [refinedResult, setRefinedResult] = useState<ImproveTranslationAccuracyOutput | null>(null);

  const handleRefineText = async () => {
    const textToRefine = transcript.trim();
    if (!textToRefine) {
      toast({
        variant: 'destructive',
        title: 'Nothing to Translate',
        description: 'Please record some audio or type some text first.',
      });
      return;
    }
    setIsRefining(true);
    setRefinedResult(null);
    try {
      const result = await improveTranslationAccuracy({ text: textToRefine, targetLanguage: getLanguageName(targetLanguage) });
      setRefinedResult(result);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'AI Translation Failed',
        description: 'An error occurred while translating the text.',
      });
    } finally {
      setIsRefining(false);
    }
  };

  const handleSave = () => {
    const originalTranscript = transcript.trim();
    if (!originalTranscript) return;

    let contentToSave = `Original Transcript (${getLanguageName(language)}):\n${originalTranscript}\n\n`;

    if (refinedResult && refinedResult.refinedText) {
      contentToSave += `Translated Sentence (${getLanguageName(targetLanguage)}):\n${refinedResult.refinedText}`;
    }

    const blob = new Blob([contentToSave], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wordweaver-translation.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Translation Saved!' });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-grid-zinc-700/[0.2] p-4 md:p-8">
      <header className="text-center mb-10">
        <h1 className="text-5xl md:text-7xl font-black font-headline bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 text-transparent bg-clip-text pb-2">
          WordWeaver
        </h1>
        <p className="mt-2 text-lg text-muted-foreground max-w-2xl">
          Speak, translate, and refine your words with the power of AI. Your voice, reimagined.
        </p>
      </header>

      <div className="flex items-center justify-center gap-4 md:gap-8 mb-10 w-full max-w-2xl">
        <div className="flex-1 flex flex-col gap-2 items-center">
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Volume2 size={16}/> Speak In</label>
          <Select value={language} onValueChange={setLanguage} disabled={isRecording}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select Language" />
            </SelectTrigger>
            <SelectContent>
              {supportedLanguages.map(lang => (
                <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-shrink-0">
          <Button
            size="icon"
            onClick={handleToggleRecording}
            className={cn(
              "w-20 h-20 rounded-full text-lg font-semibold shadow-lg transition-all duration-300 transform hover:scale-110",
              "bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700",
              isRecording && 'bg-gradient-to-br from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 animate-pulse'
            )}
            aria-label={isRecording ? 'Stop Recording' : 'Start Recording'}
          >
            {isRecording ? (
              <MicOff className="h-8 w-8" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </Button>
        </div>
        
        <div className="flex-1 flex flex-col gap-2 items-center">
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Languages size={16}/> Translate To</label>
          <Select value={targetLanguage} onValueChange={setTargetLanguage} disabled={isRecording}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select Target Language" />
            </SelectTrigger>
            <SelectContent>
              {supportedLanguages.map(lang => (
                <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <main className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <Card className="w-full bg-secondary/30 backdrop-blur-sm border-white/10 shadow-lg">
          <CardHeader>
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Your Voice</h2>
                <span className="text-sm font-medium text-muted-foreground">{getLanguageName(language)}</span>
              </div>
          </CardHeader>
          <CardContent>
            <Textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={isRecording ? "Listening..." : "Start recording or type here..."}
              className="h-64 resize-none text-base bg-background/50 border-white/10 focus-visible:ring-offset-0 focus-visible:ring-indigo-500"
            />
          </CardContent>
        </Card>

        <div className="w-full relative">
            <div className="absolute left-1/2 -translate-x-1/2 -top-12 md:top-1/2 md:-left-4 md:-translate-y-1/2 z-10">
              <Button onClick={handleRefineText} disabled={!transcript || isRefining} className="bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-primary-foreground rounded-full w-14 h-14 md:w-16 md:h-16 shadow-lg transform hover:scale-110 transition-transform">
                {isRefining ? <Loader2 className="h-6 w-6 animate-spin"/> : <Sparkles className="h-6 w-6" />}
              </Button>
            </div>

            <Card className="w-full bg-secondary/30 backdrop-blur-sm border-white/10 shadow-lg min-h-[358px] flex items-center justify-center">
            {isRefining && (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <Loader2 className="h-12 w-12 animate-spin text-purple-400" />
                <p className="mt-4 text-muted-foreground">Weaving words with AI...</p>
              </div>
            )}
            {!isRefining && refinedResult && (
              <div className="w-full animate-in fade-in-50">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold">AI Translation</h2>
                        <span className="text-sm font-medium text-muted-foreground">{getLanguageName(targetLanguage)}</span>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className='p-4 bg-background/50 rounded-md relative group'>
                    <p className="text-foreground/90 min-h-[50px]">{refinedResult.refinedText}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleCopy(refinedResult.refinedText, 'Refined Text')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </div>
            )}
             {!isRefining && !refinedResult && (
                <div className="text-center p-8">
                    <Sparkles className="mx-auto h-12 w-12 text-muted-foreground/50" />
                    <p className="mt-4 text-muted-foreground">Your translation will appear here.</p>
                </div>
            )}
          </Card>
        </div>
      </main>
      
      <footer className="mt-10 flex gap-4">
        <Button variant="outline" onClick={() => handleCopy(transcript, 'Transcript')} disabled={!transcript} className="bg-secondary/30 border-white/10 hover:bg-secondary/50">
          <Copy className="mr-2" /> Copy Original
        </Button>
        <Button variant="outline" onClick={handleSave} disabled={!transcript} className="bg-secondary/30 border-white/10 hover:bg-secondary/50">
          <Download className="mr-2" /> Save Translation
        </Button>
      </footer>
    </div>
  );
}
