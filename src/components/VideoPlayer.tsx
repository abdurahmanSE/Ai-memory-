import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  Laptop,
  ShieldCheck,
  PlayCircle,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
} from 'lucide-react';
import { EXAM_SCENES } from '../data/examScript';
import type { ExamScene } from '../types/examGuide';

export function VideoPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const totalDuration = 90; // 1.5 minutes (90 seconds)

  const timerRef = useRef<number | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  // Find active scene based on currentTime
  const activeScene: ExamScene = EXAM_SCENES.slice().reverse().find(
    (scene) => currentTime >= scene.startTime
  ) ?? EXAM_SCENES[0];

  const sceneProgress = Math.min(
    100,
    Math.max(
      0,
      ((currentTime - activeScene.startTime) / activeScene.durationSeconds) * 100
    )
  );

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  // Handle speech narration when scene changes or play/pause toggles
  useEffect(() => {
    if (!synthRef.current) return;

    if (isPlaying && !isMuted) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(activeScene.narration);
      utterance.lang = 'ar-SA';
      utterance.rate = playbackRate;
      
      // Try to select an Arabic voice if available
      const voices = synthRef.current.getVoices();
      const arabicVoice = voices.find((v) => v.lang.startsWith('ar'));
      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      utterance.onend = () => {
        // Speech ended naturally
      };

      synthRef.current.speak(utterance);
    } else {
      synthRef.current.cancel();
    }
  }, [activeScene.id, isPlaying, isMuted, playbackRate]);

  // Main playback timer loop
  useEffect(() => {
    if (isPlaying) {
      const interval = 100 / playbackRate; // update frequency
      timerRef.current = window.setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= totalDuration) {
            setIsPlaying(false);
            return totalDuration;
          }
          return prev + 0.25;
        });
      }, interval);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, playbackRate, totalDuration]);

  function handleTogglePlay() {
    setIsPlaying(!isPlaying);
  }

  function handleReset() {
    setIsPlaying(false);
    setCurrentTime(0);
    if (synthRef.current) synthRef.current.cancel();
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (synthRef.current) synthRef.current.cancel();
  }

  function handleJumpToScene(scene: ExamScene) {
    setCurrentTime(scene.startTime);
    if (synthRef.current) synthRef.current.cancel();
  }

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function getSceneIcon(iconName: string) {
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles className="w-6 h-6 text-white" aria-hidden="true" />;
      case 'Laptop':
        return <Laptop className="w-6 h-6 text-white" aria-hidden="true" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-6 h-6 text-white" aria-hidden="true" />;
      case 'PlayCircle':
        return <PlayCircle className="w-6 h-6 text-white" aria-hidden="true" />;
      case 'AlertTriangle':
        return <AlertTriangle className="w-6 h-6 text-white" aria-hidden="true" />;
      default:
        return <Sparkles className="w-6 h-6 text-white" aria-hidden="true" />;
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
      {/* Video Screen Header & Visual Stage */}
      <div className={`relative min-h-[320px] sm:min-h-[380px] bg-gradient-to-br ${activeScene.bgGradient} p-6 sm:p-10 flex flex-col justify-between text-white transition-all duration-700`}>
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-medium border border-white/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>فيديو توجيهي (دقيقة ونصف)</span>
          </div>
          <div className="bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-tabular font-bold border border-white/25">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </div>
        </div>

        {/* Central Content */}
        <div className="my-auto py-6 space-y-4 text-center sm:text-right">
          <div className="inline-flex p-3 bg-white/15 backdrop-blur-md rounded-2xl border border-white/30 shadow-lg mx-auto sm:mx-0">
            {getSceneIcon(activeScene.iconName)}
          </div>
          <div className="space-y-1.5">
            <span className="text-xs uppercase tracking-wider font-semibold text-white/80">
              {activeScene.subtitle}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight text-white drop-shadow-sm">
              {activeScene.title}
            </h2>
          </div>

          {/* Subtitles / Narration banner */}
          <div className="max-w-2xl bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/20 text-xs sm:text-sm text-white/95 leading-relaxed text-right">
            <p className="font-medium">{activeScene.narration}</p>
          </div>
        </div>

        {/* Bottom Scene Quick Indicators */}
        <div className="flex items-center justify-between pt-2 border-t border-white/20 text-xs">
          <span className="font-semibold text-white/90">
            المشهد {EXAM_SCENES.findIndex((s) => s.id === activeScene.id) + 1} من {EXAM_SCENES.length}
          </span>
          <div className="flex items-center gap-1.5">
            {EXAM_SCENES.map((scene, idx) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => handleJumpToScene(scene)}
                title={scene.title}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  scene.id === activeScene.id
                    ? 'w-8 bg-white shadow-sm'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`الانتقال إلى مشهد ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Key Points list for current scene */}
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">
          أهم نقاط هذا المشهد:
        </h3>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {activeScene.keyPoints.map((pt, i) => (
            <li
              key={i}
              className="flex items-start gap-2 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-2xs"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{pt}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Video Controls Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 space-y-3">
        {/* Scrubber bar */}
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.5}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
            aria-label="شريط تقديم الفيديو"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{currentTime >= totalDuration ? 'إعادة التشغيل' : 'تشغيل الفيديو'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="إعادة من البداية"
              className="p-2 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              aria-label="إعادة من البداية"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Playback speed selector */}
            <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-xs">
              {[1, 1.25, 1.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                    playbackRate === rate
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {/* Mute button */}
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="p-2 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              aria-label="كتم أو إطلاق الصوت"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-red-500" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
