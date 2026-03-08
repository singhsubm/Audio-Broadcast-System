import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";

window.socket = socket;

socket.on("connect", () => {
  console.log("🟢 socket connected", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("🔴 socket disconnected:", reason);
});

socket.on("connect_error", (err) => {
  console.log("❌ connect_error:", err.message);
});

function App() {
  const [status, setStatus] = useState("Idle");
  const [isConnected, setIsConnected] = useState(false);
  const [volume, setVolume] = useState(1);
  const [delay, setDelay] = useState(0); // latency k liye

  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const peerRef = useRef(null);

  // Audio Processing Refs
  const audioCtxRef = useRef(null);
  const delayNodeRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const gainNodeRef = useRef(null); // 🆕 Volume control ke liye ref

  // --- Visualizer Logic ---
  const setupVisualizerLoop = (analyser) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasCtx = canvas.getContext("2d");
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      // Clear Canvas
      canvasCtx.fillStyle = "#181818";
      canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;

        // Spotify Green Gradient
        canvasCtx.fillStyle = `rgb(29, 185, 84)`;
        canvasCtx.fillRect(
          x,
          canvas.height - barHeight,
          barWidth - 2,
          barHeight,
        );
        x += barWidth;
      }
    };
    draw();
  };

  const stopAudio = () => {
    if (audioRef.current) audioRef.current.srcObject = null;
    if (audioCtxRef.current) audioCtxRef.current.close();
    audioCtxRef.current = null;
    setIsConnected(false);
  };

  // 🔊 Step 1: Initialize Audio Context (ON CLICK)
  const initAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
    // Force Resume (Browser Policy bypass)
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // 🆕 The Magic: Delay Node Setup
  const setupAudioChain = (stream) => {
    const ctx = initAudioContext(); // ✅ FIX

    if (sourceNodeRef.current) sourceNodeRef.current.disconnect();

    sourceNodeRef.current = ctx.createMediaStreamSource(stream);

    delayNodeRef.current = ctx.createDelay(5.0);
    delayNodeRef.current.delayTime.value = delay;

    gainNodeRef.current = ctx.createGain();
    gainNodeRef.current.gain.value = volume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    setupVisualizerLoop(analyser);

    sourceNodeRef.current.connect(delayNodeRef.current);
    delayNodeRef.current.connect(gainNodeRef.current);
    gainNodeRef.current.connect(analyser);
    analyser.connect(ctx.destination);

    console.log("🔊 Audio Chain Connected");
  };

  // Sync Slider Change Handler
  const handleDelayChange = (e) => {
    const val = parseFloat(e.target.value);
    setDelay(val);
    if (delayNodeRef.current && audioCtxRef.current) {
      // Smooth transition
      delayNodeRef.current.delayTime.linearRampToValueAtTime(
        val,
        audioCtxRef.current.currentTime + 0.1,
      );
    }
  };

  // 🆕 Real-time Volume Change Handler
  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = val;
    }
  };

  useEffect(() => {
    // Socket Events
    socket.on("broadcaster", () => setStatus("Live Stream Available! 🟢"));

    socket.on("broadcaster-left", () => {
      setStatus("Stream Ended 🔴");
      stopAudio();
    });

    socket.on("offer", async (id, description) => {
      setStatus("Syncing Audio... 🔄");
      const peer = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      peerRef.current = peer;

      peer.ontrack = (event) => {
        console.log("🎧 TRACK EVENT", event);
        console.log("🎧 STREAM", event.streams[0]);
        console.log("🎧 AUDIO TRACKS", event.streams[0].getAudioTracks());

        if (audioRef.current) {
          audioRef.current.srcObject = event.streams[0];
          audioRef.current
            .play()
            .catch((e) => console.log("Autoplay blocked:", e));
        }

        setupAudioChain(event.streams[0]);

        setStatus("Connected & Playing 🎵");
        setIsConnected(true);
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) socket.emit("candidate", id, event.candidate);
      };

      await peer.setRemoteDescription(description);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socket.emit("answer", id, peer.localDescription);
    });

    socket.on("candidate", (id, candidate) => {
      peerRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
    });

    return () => {
      socket.off("broadcaster");
      socket.off("broadcaster-left");
      socket.off("offer");
      socket.off("candidate");
    };
  }, []);

  const joinStream = () => {
    // 🆕 Fix: Resume Context if suspended (Browser Policy)
    initAudioContext(); // ✅ ALWAYS unlock on click

    if (audioRef.current) {
      audioRef.current.play().catch(() => {});
    }

    setStatus("Connecting to Server...");
    socket.emit("watcher");
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      <div className="bg-card w-full max-w-md p-8 rounded-2xl shadow-2xl border border-zinc-800 text-center relative overflow-hidden">
        <h1 className="text-3xl font-bold mb-2 text-white tracking-tight">
          Silent <span className="text-spotify">Disco</span>
        </h1>
        <p
          className={`text-sm font-medium mb-6 ${isConnected ? "text-green-400" : "text-zinc-500"}`}
        >
          {status}
        </p>

        <div className="bg-black/50 rounded-lg overflow-hidden mb-6 border border-zinc-800 h-32 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width="400"
            height="150"
            className="w-full h-full"
          ></canvas>
        </div>

        {!isConnected ? (
          <button
            onClick={joinStream}
            className="w-full bg-spotify hover:bg-green-400 text-black font-bold py-4 px-8 rounded-full transition-all transform hover:scale-105 shadow-lg"
          >
            🔊 TAP TO JOIN
          </button>
        ) : (
          <div className="space-y-6 animate-fade-in-up">
            {/* Volume Control */}
            <div>
              <label className="text-xs text-zinc-400 uppercase tracking-widest">
                Volume
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={handleVolumeChange} // 🆕 Updated Handler
                className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-spotify mt-2"
              />
            </div>

            {/* Sync Control Slider */}
            <div>
              <div className="flex justify-between text-xs text-zinc-400 uppercase tracking-widest mb-2">
                <span>Sync Tuning</span>
                <span className="text-spotify">{delay}s Delay</span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.05"
                value={delay}
                onChange={handleDelayChange}
                className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <p className="text-[10px] text-zinc-500 mt-2">
                Agar echo aa raha hai, toh ise adjust karo.
              </p>
              {!isConnected && <button onClick={() => audioCtxRef.current?.resume()}>
                🔊 Fix Audio
              </button>}
            </div>
          </div>
        )}

        {/* 🆕 Hidden Audio Element (Required for connection stability) */}
        <audio ref={audioRef} autoPlay className="hidden" />
      </div>
    </div>
  );
}

export default App;
