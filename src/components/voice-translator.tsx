"use client";

import { improveTranslationAccuracy, type ImproveTranslationAccuracyOutput } from '@/ai/flows/improve-translation-accuracy';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Copy, Download, Loader2, Mic, MicOff, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

// Define the SpeechRecognition interface for TypeScript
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
  const finalTranscriptRef = useRef('');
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
      finalTranscriptRef.current = '';
      setTranscript('');
      setIsRecording(true);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.onerror = (event) => {
      toast({
        variant: 'destructive',
        title: 'Speech Recognition Error',
        description: `An error occurred: ${event.error}`,
      });
      setIsRecording(false);
    };
    
    recognition.onresult = (event) => {
      let interim_transcript = '';
      let final_transcript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final_transcript += event.results[i][0].transcript;
        } else {
          interim_transcript += event.results[i][0].transcript;
        }
      }

      if (final_transcript) {
        finalTranscriptRef.current += (finalTranscriptRef.current.length > 0 ? ' ' : '') + final_transcript;
      }
      
      setTranscript(finalTranscriptRef.current + interim_transcript);
    };
    
    recognitionRef.current = recognition;

    return () => {
      recognitionRef.current?.stop();
    }
  }, [toast, language]);

  const handleToggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      finalTranscriptRef.current = '';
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
        description: 'Please record some audio first.',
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
    a.download = 'linguascribe-translation.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Translation Saved!' });
  };

  return (
    <div className="flex flex-col items-center justify-center gap-8">
      <header className="text-center">
        <h1 className="text-4xl md:text-5xl font-bold font-headline bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text">
          LinguaScribe
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Translate, Transcribe, and Refine with AI.
        </p>
      </header>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-center text-muted-foreground">Speak in</p>
          <Select value={language} onValueChange={setLanguage} disabled={isRecording}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Select Language" />
            </SelectTrigger>
            <SelectContent>
              {supportedLanguages.map(lang => (
                <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          size="lg"
          onClick={handleToggleRecording}
          className={cn(
            "w-48 h-12 rounded-full text-lg font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 self-end",
            isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary/90'
          )}
          aria-label={isRecording ? 'Stop Recording' : 'Start Recording'}
        >
          {isRecording ? (
            <>
              <MicOff className="mr-2 h-6 w-6 animate-pulse" />
              Stop
            </>
          ) : (
            <>
              <Mic className="mr-2 h-6 w-6" />
              Start
            </>
          )}
        </Button>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-center text-muted-foreground">Translate to</p>
          <Select value={targetLanguage} onValueChange={setTargetLanguage} disabled={isRecording}>
            <SelectTrigger className="w-[220px]">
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


      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="w-full shadow-lg">
          <CardHeader>
            <CardTitle>Live Transcript</CardTitle>
            <CardDescription>
              Your spoken words appear here in real-time. ({getLanguageName(language)})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              readOnly
              value={transcript}
              placeholder="Start recording to see your transcript..."
              className="h-64 resize-none text-base bg-background"
            />
            {isRecording && <p className='text-sm text-muted-foreground mt-2'>Listening...</p>}
          </CardContent>
          <CardFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => handleCopy(transcript, 'Transcript')} disabled={!transcript}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button onClick={handleSave} variant="outline" disabled={!transcript}>
              <Download className="mr-2 h-4 w-4" /> Save
            </Button>
            <Button onClick={handleRefineText} disabled={!transcript || isRefining} className="bg-accent hover:bg-accent/90">
              <Sparkles className="mr-2 h-4 w-4" /> Translate
            </Button>
          </CardFooter>
        </Card>

        <div className="w-full">
          {isRefining && (
            <div className="flex flex-col items-center justify-center h-full rounded-lg border border-dashed shadow-sm p-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="mt-4 text-muted-foreground">Translating and refining...</p>
            </div>
          )}
          {refinedResult && (
            <Card className="w-full shadow-lg animate-in fade-in-50">
              <CardHeader>
                <CardTitle>Translation &amp; Refinement</CardTitle>
                <CardDescription>
                  Your text translated into {getLanguageName(targetLanguage)} and improved by AI.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Refined Text</h3>
                  <div className='p-4 bg-muted/50 rounded-md relative group'>
                    <p className="text-foreground/90">{refinedResult.refinedText}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleCopy(refinedResult.refinedText, 'Refined Text')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {refinedResult.alternativePhrasings && refinedResult.alternativePhrasings.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Alternative Phrasings</h3>
                    <ul className="space-y-2 list-disc list-inside text-foreground/80">
                      {refinedResult.alternativePhrasings.map((phrase, index) => (
                        <li key={index}>{phrase}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
