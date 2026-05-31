import React, { useState, useRef } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VoiceRecorder({ onTranscript }) {
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);

  const startRecording = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Voice input not supported in this browser. Try Chrome.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN'; // Works for Hindi, Hinglish, and some English
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onTranscript(transcript);
      setRecording(false);
    };

    recognition.onerror = (event) => {
      toast.error('Voice recognition error: ' + event.error);
      setRecording(false);
    };

    recognition.onend = () => setRecording(false);

    recognition.start();
    recognitionRef.current = recognition;
    setRecording(true);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  return (
    <button
      type="button"
      onClick={recording ? stopRecording : startRecording}
      title={recording ? 'Stop recording' : 'Ask by voice (Hindi/English)'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: '50%',
        border: `2px solid ${recording ? 'var(--critical)' : 'var(--border)'}`,
        background: recording ? 'rgba(239,68,68,0.1)' : 'var(--surface2)',
        cursor: 'pointer',
        transition: 'all 0.2s',
        animation: recording ? 'pulse 1.5s infinite' : 'none',
      }}
    >
      {recording ? <Square size={16} color="var(--critical)" /> : <Mic size={16} color="var(--text-muted)" />}
      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50% { box-shadow: 0 0 0 8px rgba(239,68,68,0); }
        }
      `}</style>
    </button>
  );
}
