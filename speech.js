/**
 * Dutch Web Speech TTS, SpeechRecognition, VoiceRecorder, and fuzzy Dutch evaluator.
 */

let currentUtterance = null;
let activeRecognition = null;
let cachedVoices = [];

export function isTtsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isSpeechRecognitionSupported() {
  if (typeof window === "undefined") return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isRecorderSupported() {
  return Boolean(
    typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function" &&
      typeof window.MediaRecorder !== "undefined"
  );
}

export function loadVoices() {
  if (!isTtsSupported()) return [];
  const all = window.speechSynthesis.getVoices() || [];
  cachedVoices = all;
  return all;
}

export function getDutchVoices() {
  const all = loadVoices();
  const dutch = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith("nl"));
  // Prefer nl-NL before nl-BE, and local/enhanced voices first
  return dutch.sort((a, b) => {
    const aNL = a.lang.toLowerCase() === "nl-nl" ? 0 : 1;
    const bNL = b.lang.toLowerCase() === "nl-nl" ? 0 : 1;
    if (aNL !== bNL) return aNL - bNL;
    return a.name.localeCompare(b.name);
  });
}

export function onVoicesChanged(callback) {
  if (!isTtsSupported()) return () => {};
  const handler = () => {
    loadVoices();
    callback(getDutchVoices());
  };
  window.speechSynthesis.addEventListener("voiceschanged", handler);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", handler);
}

export function pickVoice(preferredURI = "") {
  const dutch = getDutchVoices();
  if (preferredURI) {
    const match = dutch.find((v) => v.voiceURI === preferredURI);
    if (match) return match;
  }
  return dutch[0] || null;
}

export function stopSpeaking() {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancel quirks
  }
  currentUtterance = null;
}

/**
 * Speak Dutch text aloud. Resolves when finished (or on safety timeout).
 */
export function speakDutch(text, { voiceURI = "", rate = 0.9, onStart, onEnd } = {}) {
  return new Promise((resolve) => {
    if (!text || !isTtsSupported()) {
      if (onEnd) onEnd();
      resolve();
      return;
    }

    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    const chosenVoice = pickVoice(voiceURI);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = "nl-NL";
    }
    utterance.rate = Number(rate) || 0.9;
    utterance.pitch = 1.0;

    let finished = false;
    const wordCount = text.trim().split(/\s+/).length;
    const safetyMs = Math.max(3500, Math.round((wordCount / Math.max(0.5, utterance.rate)) * 750) + 2500);
    const safetyTimer = setTimeout(() => finish(), safetyMs);

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(safetyTimer);
      if (currentUtterance === utterance) {
        currentUtterance = null;
      }
      if (onEnd) onEnd();
      resolve();
    }

    utterance.onstart = () => {
      if (onStart) onStart();
    };
    utterance.onend = () => finish();
    utterance.onerror = () => finish();

    currentUtterance = utterance;
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  });
}

/**
 * Start Dutch SpeechRecognition. Returns a stop() handle.
 */
export function startListening({
  onResult,
  onError,
  onEnd,
  continuous = true,
  interimResults = true,
} = {}) {
  if (!isSpeechRecognitionSupported()) {
    if (onError) {
      onError(
        "Live spraakherkenning wordt niet ondersteund in deze browser. Gebruik Chrome of Edge voor automatische transcriptie, of gebruik de opnameknop / tekstinvoer."
      );
    }
    return { stop: () => {} };
  }

  stopListening();

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRec();
  recognition.lang = "nl-NL";
  recognition.continuous = continuous;
  recognition.interimResults = interimResults;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";
  let stoppedManually = false;

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += (finalTranscript ? " " : "") + piece.trim();
      } else {
        interim += piece;
      }
    }
    if (onResult) {
      onResult({
        finalText: finalTranscript.trim(),
        interimText: interim.trim(),
        combined: [finalTranscript.trim(), interim.trim()].filter(Boolean).join(" "),
      });
    }
  };

  recognition.onerror = (event) => {
    const code = event.error || "unknown";
    let msg = "Kon niet luisteren via de microfoon.";
    if (code === "not-allowed" || code === "service-not-allowed") {
      msg = "Microfoontoegang is geweigerd. Sta de microfoon toe in je browser of typ je antwoord.";
    } else if (code === "no-speech") {
      msg = "Geen spraak gehoord — probeer iets dichter bij de microfoon te spreken.";
    } else if (code === "network") {
      msg = "Spraakherkenning heeft internet nodig in sommige browsers. Je kunt altijd opnemen of typen.";
    }
    if (onError) onError(msg, code);
  };

  recognition.onend = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    if (onEnd) onEnd({ stoppedManually, finalText: finalTranscript.trim() });
  };

  activeRecognition = recognition;
  try {
    recognition.start();
  } catch (err) {
    if (onError) onError("Microfoon kon niet starten: " + (err?.message || err));
  }

  return {
    stop: () => {
      stoppedManually = true;
      try {
        recognition.stop();
      } catch {
        // Ignore if already stopped
      }
    },
  };
}

export function stopListening() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // Ignore
    }
    activeRecognition = null;
  }
}

/**
 * Simple MediaRecorder wrapper so learners can hear themselves speak.
 */
export class VoiceRecorder {
  constructor() {
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
    this.lastUrl = null;
  }

  async start() {
    if (!isRecorderSupported()) {
      throw new Error("Audio-opname wordt niet ondersteund in deze browser.");
    }
    this.cleanupUrl();
    this.chunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.recorder = new MediaRecorder(this.stream);
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    this.recorder.start();
  }

  stop() {
    return new Promise((resolve) => {
      if (!this.recorder || this.recorder.state === "inactive") {
        this.releaseStream();
        resolve(this.lastUrl);
        return;
      }
      this.recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.recorder.mimeType || "audio/webm" });
        this.lastUrl = URL.createObjectURL(blob);
        this.releaseStream();
        resolve(this.lastUrl);
      };
      try {
        this.recorder.stop();
      } catch {
        this.releaseStream();
        resolve(null);
      }
    });
  }

  releaseStream() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  cleanupUrl() {
    if (this.lastUrl) {
      URL.revokeObjectURL(this.lastUrl);
      this.lastUrl = null;
    }
  }

  dispose() {
    this.releaseStream();
    this.cleanupUrl();
  }
}

/**
 * Normalize Dutch text for forgiving oral/written comparison.
 */
export function normalizeDutch(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,!?;:"'()\[\]„”‘’\-—–]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Evaluate user answer against a list of accepted Dutch variants.
 * Returns { status: 'exact' | 'close' | 'miss', score: number (0..1), normalizedUser }
 */
export function evaluateDutchAnswer(userText, acceptedAnswers = []) {
  const normUser = normalizeDutch(userText);
  if (!normUser) {
    return { status: "miss", score: 0, normalizedUser: "" };
  }

  const userWords = normUser.split(" ").filter(Boolean);
  let bestScore = 0;

  for (const candidate of acceptedAnswers) {
    const normCand = normalizeDutch(candidate);
    if (normUser === normCand) {
      return { status: "exact", score: 1, normalizedUser: normUser };
    }
    const candWords = normCand.split(" ").filter(Boolean);
    if (!candWords.length) continue;

    // Word bag overlap + order bonus
    const candSet = new Set(candWords);
    let hits = 0;
    for (const w of userWords) {
      if (candSet.has(w)) hits += 1;
    }
    const precision = hits / Math.max(1, userWords.length);
    const recall = hits / candWords.length;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    if (f1 > bestScore) bestScore = f1;
  }

  if (bestScore >= 0.85) {
    return { status: "close", score: bestScore, normalizedUser: normUser };
  }
  return { status: "miss", score: bestScore, normalizedUser: normUser };
}

export function detectTargetWords(text, targets = []) {
  const norm = normalizeDutch(text);
  return targets.map((t) => {
    const normTarget = normalizeDutch(t);
    return {
      word: t,
      hit: Boolean(normTarget && norm.includes(normTarget)),
    };
  });
}
