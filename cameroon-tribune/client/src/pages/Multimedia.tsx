import { useState, useRef, useEffect } from "react";
import { Play, Pause, SkipForward, SkipBack, Share2, Download, List, Mic, Activity, Clock, Heart, X } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { motion, AnimatePresence } from "framer-motion";

interface PodcastItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  date: string;
  category: string;
  image: string;
  audioUrl: string;
}

interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  date: string;
}

const MOCK_PODCASTS: PodcastItem[] = [
  {
    id: "1",
    title: "Flash Info : L'essentiel de l'actu ce matin",
    description: "Retrouvez les titres de la presse nationale et les informations de dernière minute avec Cameroon Tribune.",
    duration: "05:42",
    date: "26 Mars 2026",
    category: "L'ESSENTIEL",
    image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=800&auto=format&fit=crop",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: "2",
    title: "Le Dossier de la Rédaction : Économie Numérique",
    description: "Comment le Cameroun se positionne sur le marché de l'intelligence artificielle et des startups.",
    duration: "12:15",
    date: "24 Mars 2026",
    category: "GÉOPOLITIQUE",
    image: "https://images.unsplash.com/photo-1478737270239-2fccd27ee1f3?q=80&w=800&auto=format&fit=crop",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: "3",
    title: "Sports : Préparatifs des Lions Indomptables",
    description: "Analyse des choix tactiques et état de forme des joueurs avant le prochain match qualificatif.",
    duration: "08:30",
    date: "22 Mars 2026",
    category: "SPORTS",
    image: "https://images.unsplash.com/photo-1524169358666-79f22534bc6e?q=80&w=800&auto=format&fit=crop",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  },
];

const MOCK_VIDEOS: VideoItem[] = [
  {
    id: "v1",
    title: "Inauguration du nouveau port en eau profonde : Les enjeux économiques",
    thumbnail: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=800&auto=format&fit=crop",
    duration: "10:24",
    views: "12K",
    date: "Il y a 2 jours"
  },
  {
    id: "v2",
    title: "Interview exclusive avec le Ministre des Finances sur le budget 2026",
    thumbnail: "https://images.unsplash.com/photo-1478737270239-2fccd27ee1f3?q=80&w=800&auto=format&fit=crop",
    duration: "15:45",
    views: "8.5K",
    date: "Il y a 4 jours"
  },
  {
    id: "v3",
    title: "Reportage : La renaissance de la filière cacao au Cameroun",
    thumbnail: "https://images.unsplash.com/photo-1524169358666-79f22534bc6e?q=80&w=800&auto=format&fit=crop",
    duration: "08:12",
    views: "24K",
    date: "Il y a 1 semaine"
  }
];

export default function Multimedia() {
  const [activeTab, setActiveTab] = useState<"audio" | "video">("video");
  const [currentTrack, setCurrentTrack] = useState<PodcastItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = (track: PodcastItem) => {
    if (currentTrack?.id === track.id) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentTrack(track);
      setIsPlaying(true);
      setProgress(0);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback error:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    const handleTimeUpdate = () => {
      if (audioRef.current) {
        const value = (audioRef.current.currentTime / audioRef.current.duration) * 100;
        setProgress(value || 0);
      }
    };

    const audio = audioRef.current;
    if (audio) {
      audio.addEventListener('timeupdate', handleTimeUpdate);
      return () => audio.removeEventListener('timeupdate', handleTimeUpdate);
    }
  }, [currentTrack]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-gray-100">
      <Header />

      {/* Hero Section - Dark & Premium */}
      <section className="relative pt-24 pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A8A43]/10 to-transparent pointer-events-none" />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-12">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="md:w-1/2"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0A8A43]/10 text-[#0A8A43] rounded-full text-xs font-bold mb-6 border border-[#0A8A43]/20">
                <Activity className="w-3 h-3" />
                MULTIMÉDIA CT
              </div>
              <h1 className="text-5xl lg:text-7xl font-black mb-8 leading-tight tracking-tight">
                L'info en <span className="text-[#0A8A43]">Mouvement</span>.
              </h1>
              <p className="text-xl text-gray-400 leading-relaxed mb-10 max-w-lg">
                Vidéos, reportages, podcasts et flash infos. Le meilleur du contenu multimédia de Cameroon Tribune en Haute Définition.
              </p>
              
              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => setActiveTab("video")}
                  className={`px-8 py-4 rounded-2xl font-bold transition-all shadow-lg flex items-center gap-2 ${activeTab === "video" ? "bg-[#0A8A43] text-white" : "bg-white/5 text-white hover:bg-white/10"}`}
                >
                  <Play className="w-5 h-5 fill-current" />
                  NOS VIDÉOS
                </button>
                <button 
                  onClick={() => setActiveTab("audio")}
                  className={`px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-2 ${activeTab === "audio" ? "bg-[#0A8A43] text-white" : "bg-white/5 text-white hover:bg-white/10"}`}
                >
                  <Mic className="w-5 h-5" />
                  NOS PODCASTS
                </button>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="md:w-1/2 relative group"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-[2.5rem] shadow-2xl border border-white/10">
                <img 
                  src="https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=800&auto=format&fit=crop" 
                  alt="Feature Media"
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute bottom-8 left-8 right-8">
                  <div className="text-[#E8C21A] text-xs font-bold mb-2 tracking-widest uppercase">Évènement spécial</div>
                  <h3 className="text-2xl font-bold">Inauguration du Port Autonome de Kribi</h3>
                </div>
                
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                   <div className="w-16 h-16 bg-[#0A8A43]/90 rounded-full flex items-center justify-center text-white backdrop-blur-sm cursor-pointer hover:scale-110 transition-all">
                      <Play className="w-8 h-8 fill-current ml-1" />
                   </div>
                </div>
              </div>
              
              {/* Decorative rings */}
              <div className="absolute -inset-8 border border-white/5 rounded-full pointer-events-none -z-10 animate-pulse" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Interactive Tabs Section */}
      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-20">
        <div className="flex items-center justify-between mb-12 border-b border-white/10 pb-6">
          <div className="flex items-center gap-4 text-2xl font-bold">
            {activeTab === "video" ? <Play className="text-[#0A8A43]" /> : <Mic className="text-[#0A8A43]" />}
            <h2>{activeTab === "video" ? "Vidéos & Reportages" : "Épisodes Récents (Audio)"}</h2>
          </div>
          <div className="flex items-center bg-white/5 p-1 rounded-xl">
             <button 
                onClick={() => setActiveTab("video")}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === "video" ? "bg-[#0A8A43] text-white" : "text-gray-400 hover:text-white"}`}
             >
                VIDÉO
             </button>
             <button 
                onClick={() => setActiveTab("audio")}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === "audio" ? "bg-[#0A8A43] text-white" : "text-gray-400 hover:text-white"}`}
             >
                AUDIO
             </button>
          </div>
        </div>

        {activeTab === "video" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {MOCK_VIDEOS.map((video, idx) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="group cursor-pointer"
              >
                <div className="relative aspect-video rounded-2xl overflow-hidden mb-4 shadow-lg">
                  <img src={video.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-x-0 bottom-0 top-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-3 right-3 px-1.5 py-0.5 bg-black/70 rounded text-[10px] font-bold">
                    {video.duration}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-12 h-12 bg-[#F21F26] rounded-full flex items-center justify-center text-white shadow-xl">
                      <Play className="w-6 h-6 fill-current ml-1" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-2">
                   <span className="text-[10px] font-bold text-[#F21F26] bg-[#F21F26]/10 px-2 py-0.5 rounded border border-[#F21F26]/20">VIDÉO</span>
                   <span className="text-xs text-gray-500">{video.views} vues • {video.date}</span>
                </div>
                <h3 className="font-bold text-lg group-hover:text-[#0A8A43] transition-colors line-clamp-2">{video.title}</h3>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {MOCK_PODCASTS.map((track, idx) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`p-4 rounded-2xl border transition-all flex items-center gap-6 group hover:bg-white/5 ${
                  currentTrack?.id === track.id ? "bg-white/10 border-[#0A8A43]/50" : "bg-[#14181F] border-white/5"
                }`}
              >
                <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={track.image} alt="" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => togglePlay(track)}
                    className={`absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity ${
                      currentTrack?.id === track.id && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {currentTrack?.id === track.id && isPlaying ? (
                      <Pause className="text-white fill-current w-6 h-6" />
                    ) : (
                      <Play className="text-white fill-current w-6 h-6 ml-1" />
                    )}
                  </button>
                </div>
  
                <div className="flex-grow">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-[10px] font-bold text-[#0A8A43] bg-[#0A8A43]/10 px-2 py-0.5 rounded uppercase tracking-wider border border-[#0A8A43]/20">
                      {track.category}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {track.date}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-[#0A8A43] transition-colors">{track.title}</h3>
                  <p className="text-sm text-gray-500 line-clamp-1">{track.description}</p>
                </div>
  
                <div className="hidden lg:flex flex-col items-end gap-2 text-right">
                  <span className="text-sm font-bold text-gray-400">{track.duration}</span>
                  <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="text-gray-500 hover:text-white transition-colors"><Heart className="w-4 h-4" /></button>
                    <button className="text-gray-500 hover:text-white transition-colors"><Download className="w-4 h-4" /></button>
                    <button className="text-gray-500 hover:text-white transition-colors"><Share2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Floating Audio Player */}
      <AnimatePresence>
        {currentTrack && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 bg-[#0A0C10] border-t border-white/10 z-[100] px-6 py-4 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
          >
            <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-8">
              {/* Information */}
              <div className="flex items-center gap-4 w-[30%]">
                <img src={currentTrack.image} alt="" className="w-14 h-14 rounded-lg object-cover" />
                <div className="min-w-0">
                  <h4 className="font-bold text-sm truncate">{currentTrack.title}</h4>
                  <p className="text-xs text-[#0A8A43] font-medium">Cameroon Tribune Podcast</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-col items-center gap-2 flex-grow max-w-2xl">
                <div className="flex items-center gap-8">
                  <button className="text-gray-500 hover:text-white transition-colors"><SkipBack /></button>
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-12 h-12 bg-[#0A8A43] hover:bg-[#066833] rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    {isPlaying ? <Pause className="fill-current w-5 h-5" /> : <Play className="fill-current w-5 h-5 ml-1" />}
                  </button>
                  <button className="text-gray-500 hover:text-white transition-colors"><SkipForward /></button>
                </div>
                
                <div className="w-full flex items-center gap-3">
                  <span className="text-[10px] text-gray-500 font-medium">0:00</span>
                  <div className="flex-grow h-1.5 bg-white/5 rounded-full relative overflow-hidden group cursor-pointer">
                    <div 
                      className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#0A8A43] to-[#E8C21A] rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500 font-medium">{currentTrack.duration}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-6 w-[30%]">
                <button className="text-gray-500 hover:text-white transition-colors" title="Liste de lecture"><List className="w-5 h-5" /></button>
              </div>
            </div>
            <audio ref={audioRef} src={currentTrack.audioUrl} onEnded={() => setIsPlaying(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
