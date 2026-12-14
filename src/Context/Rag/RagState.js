import React, { useCallback, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import RagContext from "./RagContext";
import MethodGet, {
  MethodDelete,
  MethodGetPDF,
  MethodPatch,
  MethodPost,
  MethodPut,
} from "../../Config/Service";

const DEFAULT_VOICES = [
  { id: "Aoede", label: "Elena · Natural y fluida", gender: "Femenina" },
  { id: "Kore", label: "Valeria · Ejecutiva y clara", gender: "Femenina" },
  { id: "Despina", label: "Sofía · Cálida y suave", gender: "Femenina" },
  { id: "Puck", label: "Mateo · Dinámico y cercano", gender: "Masculina" },
  { id: "Charon", label: "Alejandro · Analítico y firme", gender: "Masculina" },
  { id: "Achird", label: "Daniel · Amigable y conversacional", gender: "Masculina" },
];

const FEMALE_VOICE_IDS = new Set(["Aoede", "Kore", "Despina"]);

function base64ToBlobUrl(base64Data, mimeType = "audio/wav") {
  const clean = String(base64Data || "").includes(",")
    ? String(base64Data).split(",")[1]
    : String(base64Data || "");
  const binary = window.atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || "");
      const base64 = res.includes(",") ? res.split(",")[1] : res;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function isRequestCanceled(error) {
  return (
    error?.code === "ERR_CANCELED" ||
    error?.name === "CanceledError" ||
    error?.name === "AbortError"
  );
}

function pickBestBrowserSpanishVoice(preferFemale = true) {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const spanishVoices = voices.filter((v) =>
    String(v.lang || "").toLowerCase().startsWith("es")
  );
  if (spanishVoices.length === 0) return null;

  const femaleHints = ["sabina", "dalia", "paloma", "elena", "helena", "paulina", "laura", "monica", "female", "mujer"];
  const maleHints = ["jorge", "alvaro", "alonso", "raul", "pablo", "diego", "carlos", "male", "hombre"];
  const targetHints = preferFemale ? femaleHints : maleHints;

  const scoreVoice = (v) => {
    const name = String(v.name || "").toLowerCase();
    const lang = String(v.lang || "").toLowerCase();
    let score = 0;
    if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 50;
    if (name.includes("google") || name.includes("microsoft")) score += 20;
    if (lang === "es-mx" || lang === "es-419" || lang === "es-us") score += 15;
    if (targetHints.some((h) => name.includes(h))) score += 18;
    return score;
  };

  return [...spanishVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
}

const RagState = ({ children }) => {
  const [status, setStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [latestSuggestions, setLatestSuggestions] = useState([]);
  const [sending, setSending] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Estado global de Voz Neuronal Humanoide y Micrófono
  const [autoSpeak, setAutoSpeakState] = useState(() => {
    try {
      return window.localStorage.getItem("rag_ai_auto_speak") === "true";
    } catch {
      return false;
    }
  });
  const [selectedVoice, setSelectedVoiceState] = useState(() => {
    try {
      return window.localStorage.getItem("rag_ai_voice_id") || "Aoede";
    } catch {
      return "Aoede";
    }
  });
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [isSpeechPaused, setIsSpeechPaused] = useState(false);
  const [speechRate, setSpeechRateState] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem("rag_ai_speech_rate"));
      return saved >= 0.85 && saved <= 1.5 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [loadingSpeechMessageId, setLoadingSpeechMessageId] = useState(null);
  const [speechEngineMode, setSpeechEngineMode] = useState(null);
  const [transcribingAudio, setTranscribingAudio] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState("");

  const activeAudioRef = useRef(null);
  const audioCacheRef = useRef(new Map());
  const autoSpeakRef = useRef(autoSpeak);
  const selectedVoiceRef = useRef(selectedVoice);
  const speechRateRef = useRef(speechRate);
  const queryAbortRef = useRef(null);
  const snapshotBeforeMutationRef = useRef(null);
  const pendingDraftTextRef = useRef("");

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    selectedVoiceRef.current = selectedVoice;
  }, [selectedVoice]);

  useEffect(() => {
    speechRateRef.current = speechRate;
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.playbackRate = speechRate;
      } catch {
        /* ignore */
      }
    }
  }, [speechRate]);

  // Precargar catálogo local de voces del navegador como respaldo offline
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    const cacheMap = audioCacheRef.current;
    return () => {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      cacheMap.forEach((blobUrl) => {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch {
          /* ignore */
        }
      });
      cacheMap.clear();
    };
  }, []);

  const setAutoSpeak = useCallback((nextVal) => {
    setAutoSpeakState((prev) => {
      const resolved = typeof nextVal === "function" ? nextVal(prev) : Boolean(nextVal);
      try {
        window.localStorage.setItem("rag_ai_auto_speak", String(resolved));
      } catch {
        /* ignore */
      }
      return resolved;
    });
  }, []);

  const setSelectedVoice = useCallback((voiceId) => {
    const clean = String(voiceId || "Aoede").trim() || "Aoede";
    setSelectedVoiceState(clean);
    try {
      window.localStorage.setItem("rag_ai_voice_id", clean);
    } catch {
      /* ignore */
    }
  }, []);

  const setSpeechRate = useCallback((rate) => {
    const numeric = Number(rate) || 1;
    const clamped = Math.min(1.5, Math.max(0.85, numeric));
    setSpeechRateState(clamped);
    try {
      window.localStorage.setItem("rag_ai_speech_rate", String(clamped));
    } catch {
      /* ignore */
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {
        /* ignore */
      }
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setIsSpeechPaused(false);
    setLoadingSpeechMessageId(null);
    setSpeechEngineMode(null);
  }, []);

  const togglePauseSpeaking = useCallback(() => {
    if (!speakingMessageId) return;

    if (activeAudioRef.current) {
      if (activeAudioRef.current.paused) {
        activeAudioRef.current.play().catch(() => {});
        setIsSpeechPaused(false);
      } else {
        activeAudioRef.current.pause();
        setIsSpeechPaused(true);
      }
      return;
    }

    if (typeof window !== "undefined" && window.speechSynthesis) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsSpeechPaused(false);
      } else if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        setIsSpeechPaused(true);
      }
    }
  }, [speakingMessageId]);

  const cancelPendingQuery = useCallback(() => {
    if (queryAbortRef.current) {
      queryAbortRef.current.abort();
      queryAbortRef.current = null;
    }
    if (snapshotBeforeMutationRef.current) {
      setMessages(snapshotBeforeMutationRef.current);
      snapshotBeforeMutationRef.current = null;
    }
    if (pendingDraftTextRef.current) {
      setRestoredDraft(pendingDraftTextRef.current);
      pendingDraftTextRef.current = "";
    }
    setSending(false);
  }, []);

  const consumeRestoredDraft = useCallback(() => {
    setRestoredDraft("");
  }, []);

  const playBrowserFallbackSpeech = useCallback((msgId, spokenText, voiceId) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setSpeakingMessageId(null);
      setLoadingSpeechMessageId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    const preferFemale = FEMALE_VOICE_IDS.has(voiceId);
    const chosenVoice = pickBestBrowserSpanishVoice(preferFemale);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = "es-MX";
    }
    utterance.rate = Math.min(1.45, Math.max(0.85, (speechRateRef.current || 1) * 1.02));
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setLoadingSpeechMessageId(null);
      setIsSpeechPaused(false);
      setSpeakingMessageId(msgId);
      setSpeechEngineMode("local");
    };
    utterance.onend = () => {
      setSpeakingMessageId((prev) => (prev === msgId ? null : prev));
      setIsSpeechPaused(false);
      setSpeechEngineMode(null);
    };
    utterance.onerror = () => {
      setLoadingSpeechMessageId(null);
      setSpeakingMessageId((prev) => (prev === msgId ? null : prev));
      setIsSpeechPaused(false);
      setSpeechEngineMode(null);
    };

    setLoadingSpeechMessageId(null);
    setIsSpeechPaused(false);
    setSpeakingMessageId(msgId);
    setSpeechEngineMode("local");
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakMessage = useCallback(
    async (messageObj, customVoiceId) => {
      if (!messageObj) return;
      const msgId = messageObj.id || `speech-${Date.now()}`;
      const voiceId = customVoiceId || selectedVoiceRef.current || "Aoede";

      // Si ya está leyendo este mismo mensaje, detener al hacer clic
      if (speakingMessageId === msgId || loadingSpeechMessageId === msgId) {
        stopSpeaking();
        return;
      }

      stopSpeaking();

      const rawText = String(
        messageObj.spoken_text || messageObj.content || ""
      ).trim();
      if (!rawText) return;

      const cacheKey = `${msgId}::${voiceId}`;
      const cachedUrl = audioCacheRef.current.get(cacheKey);

      const playAudioUrl = (blobUrl) => {
        const audio = new Audio(blobUrl);
        audio.playbackRate = speechRateRef.current || 1;
        activeAudioRef.current = audio;
        audio.onplay = () => {
          setLoadingSpeechMessageId(null);
          setIsSpeechPaused(false);
          setSpeakingMessageId(msgId);
          setSpeechEngineMode("neural");
        };
        audio.onended = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          setSpeakingMessageId((prev) => (prev === msgId ? null : prev));
          setIsSpeechPaused(false);
          setSpeechEngineMode(null);
        };
        audio.onerror = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          setLoadingSpeechMessageId(null);
          setSpeakingMessageId((prev) => (prev === msgId ? null : prev));
          setIsSpeechPaused(false);
          setSpeechEngineMode(null);
        };
        audio.play().catch(() => {
          setLoadingSpeechMessageId(null);
          playBrowserFallbackSpeech(msgId, rawText, voiceId);
        });
      };

      if (cachedUrl) {
        playAudioUrl(cachedUrl);
        return;
      }

      setLoadingSpeechMessageId(msgId);

      try {
        const res = await MethodPost("/rag/speak", {
          text: rawText,
          voice: voiceId,
          is_spoken_script: Boolean(messageObj.spoken_text),
        });

        const data = res.data || {};
        if (data.mode === "gemini_neural_tts" && data.audio_base64) {
          const blobUrl = base64ToBlobUrl(
            data.audio_base64,
            data.mime_type || "audio/wav"
          );
          audioCacheRef.current.set(cacheKey, blobUrl);
          playAudioUrl(blobUrl);
          return;
        }

        const fallbackScript = String(data.spoken_text || rawText).trim();
        playBrowserFallbackSpeech(msgId, fallbackScript, voiceId);
      } catch (error) {
        console.warn("Respaldo de síntesis local activado:", error);
        playBrowserFallbackSpeech(msgId, rawText, voiceId);
      }
    },
    [
      speakingMessageId,
      loadingSpeechMessageId,
      stopSpeaking,
      playBrowserFallbackSpeech,
    ]
  );

  const transcribeVoiceBlob = useCallback(async (audioBlob, mimeType) => {
    if (!audioBlob || audioBlob.size === 0) return "";
    setTranscribingAudio(true);
    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const res = await MethodPost("/rag/transcribe", {
        audio_base64: audioBase64,
        mime_type: mimeType || audioBlob.type || "audio/webm",
      });
      return String(res.data?.text || "").trim();
    } finally {
      setTranscribingAudio(false);
    }
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await MethodGet("/rag/status");
      setStatus(res.data);
      return res.data;
    } catch (error) {
      console.error("No se pudo obtener el estado del RAG:", error);
      return null;
    }
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await MethodGet("/rag/conversations");
      setConversations(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("No se pudieron cargar las conversaciones IA:", error);
    }
  }, []);

  const selectConversation = useCallback(
    async (conversationId) => {
      if (!conversationId) return;
      stopSpeaking();
      setLoadingConversation(true);
      setActiveConversationId(conversationId);
      setLatestSuggestions([]);
      try {
        const res = await MethodGet(`/rag/conversations/${conversationId}`);
        setMessages(Array.isArray(res.data?.messages) ? res.data.messages : []);
      } catch (error) {
        console.error("Error al cargar conversación:", error);
        Swal.fire(
          "Error",
          "No se pudo cargar la conversación seleccionada.",
          "error"
        );
      } finally {
        setLoadingConversation(false);
      }
    },
    [stopSpeaking]
  );

  const startNewConversation = useCallback(() => {
    stopSpeaking();
    setActiveConversationId(null);
    setMessages([]);
    setLatestSuggestions([]);
  }, [stopSpeaking]);

  const sendMessage = useCallback(
    async (text, options = {}) => {
      const trimmed = String(text || "").trim();
      const attachments = Array.isArray(options?.attachments)
        ? options.attachments
        : [];
      if ((!trimmed && attachments.length === 0) || sending) return null;

      stopSpeaking();

      const displayPrompt =
        attachments.length > 0
          ? `${attachments.map((a) => `📎 ${a.name}`).join(" · ")}\n${trimmed || "Analizar archivo adjunto"}`
          : trimmed;

      const optimisticUserMsg = {
        id: `temp-user-${Date.now()}`,
        role: "user",
        content: displayPrompt,
        citations: [],
        tools_used: [],
        created_at: new Date().toISOString(),
      };

      const abortController = new AbortController();
      queryAbortRef.current = abortController;
      pendingDraftTextRef.current = trimmed;

      setMessages((prev) => {
        snapshotBeforeMutationRef.current = prev;
        return [...prev, optimisticUserMsg];
      });
      setLatestSuggestions([]);
      setSending(true);

      try {
        const res = await MethodPost(
          "/rag/chat",
          {
            message: trimmed,
            conversation_id: activeConversationId,
            page_context: options?.pageContext || undefined,
            attachments: attachments.length > 0 ? attachments : undefined,
          },
          { signal: abortController.signal }
        );

        snapshotBeforeMutationRef.current = null;
        pendingDraftTextRef.current = "";

        const {
          conversation,
          user_message: savedUserMsg,
          assistant_message: assistantMsg,
          suggestions,
          spoken_text: topLevelSpokenText,
          proposed_actions: topLevelActions,
          gemini_configured: geminiConfigured,
        } = res.data;

        const enrichedAssistantMsg = assistantMsg
          ? {
              ...assistantMsg,
              spoken_text:
                assistantMsg.spoken_text || topLevelSpokenText || undefined,
              proposed_actions:
                assistantMsg.proposed_actions || topLevelActions || [],
            }
          : null;

        if (conversation?.id) {
          setActiveConversationId(conversation.id);
          setConversations((prev) => {
            const filtered = prev.filter((c) => c.id !== conversation.id);
            return [conversation, ...filtered];
          });
        }

        setMessages((prev) => {
          const withoutTemp = prev.filter(
            (m) => m.id !== optimisticUserMsg.id
          );
          return [...withoutTemp, savedUserMsg, enrichedAssistantMsg].filter(
            Boolean
          );
        });

        const nextSuggestions = Array.isArray(suggestions)
          ? suggestions
          : Array.isArray(assistantMsg?.suggestions)
            ? assistantMsg.suggestions
            : [];
        setLatestSuggestions(nextSuggestions);

        if (typeof geminiConfigured === "boolean") {
          setStatus((prev) =>
            prev ? { ...prev, gemini_configured: geminiConfigured } : prev
          );
        }

        if (
          enrichedAssistantMsg &&
          (autoSpeakRef.current || Boolean(options?.triggerAutoSpeak))
        ) {
          setTimeout(() => {
            speakMessage(enrichedAssistantMsg);
          }, 80);
        }

        return res.data;
      } catch (error) {
        if (isRequestCanceled(error)) {
          return null;
        }
        snapshotBeforeMutationRef.current = null;
        pendingDraftTextRef.current = "";
        setMessages((prev) =>
          prev.filter((m) => m.id !== optimisticUserMsg.id)
        );
        const errMsg =
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          "No fue posible comunicarse con el asistente IA.";
        Swal.fire("Error", errMsg, "error");
        return null;
      } finally {
        if (queryAbortRef.current === abortController) {
          queryAbortRef.current = null;
        }
        setSending(false);
      }
    },
    [activeConversationId, sending, stopSpeaking, speakMessage]
  );

  const editSentMessage = useCallback(
    async (messageId, newText, options = {}) => {
      const trimmed = String(newText || "").trim();
      if (!trimmed || !activeConversationId || !messageId || sending) {
        return null;
      }

      stopSpeaking();

      const abortController = new AbortController();
      queryAbortRef.current = abortController;
      pendingDraftTextRef.current = "";

      setMessages((prev) => {
        snapshotBeforeMutationRef.current = prev;
        const idx = prev.findIndex((m) => m.id === messageId);
        if (idx === -1) return prev;
        const kept = prev.slice(0, idx);
        return [
          ...kept,
          {
            ...prev[idx],
            content: trimmed,
          },
        ];
      });
      setLatestSuggestions([]);
      setSending(true);

      try {
        const res = await MethodPut(
          `/rag/conversations/${activeConversationId}/messages/${messageId}`,
          {
            message: trimmed,
            page_context: options?.pageContext || undefined,
          },
          { signal: abortController.signal }
        );

        snapshotBeforeMutationRef.current = null;
        const {
          conversation,
          messages: updatedMessages,
          assistant_message: assistantMsg,
          suggestions,
          spoken_text: topLevelSpokenText,
        } = res.data;

        if (conversation?.id) {
          setConversations((prev) => {
            const filtered = prev.filter((c) => c.id !== conversation.id);
            return [conversation, ...filtered];
          });
        }

        if (Array.isArray(updatedMessages)) {
          setMessages(updatedMessages);
        }

        const nextSuggestions = Array.isArray(suggestions)
          ? suggestions
          : Array.isArray(assistantMsg?.suggestions)
            ? assistantMsg.suggestions
            : [];
        setLatestSuggestions(nextSuggestions);

        const enrichedAssistantMsg = assistantMsg
          ? {
              ...assistantMsg,
              spoken_text:
                assistantMsg.spoken_text || topLevelSpokenText || undefined,
            }
          : null;

        if (enrichedAssistantMsg && autoSpeakRef.current) {
          setTimeout(() => {
            speakMessage(enrichedAssistantMsg);
          }, 80);
        }

        return res.data;
      } catch (error) {
        if (isRequestCanceled(error)) {
          return null;
        }
        if (snapshotBeforeMutationRef.current) {
          setMessages(snapshotBeforeMutationRef.current);
          snapshotBeforeMutationRef.current = null;
        }
        const errMsg =
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          "No fue posible editar y regenerar el mensaje.";
        Swal.fire("Error", errMsg, "error");
        return null;
      } finally {
        if (queryAbortRef.current === abortController) {
          queryAbortRef.current = null;
        }
        setSending(false);
      }
    },
    [activeConversationId, sending, stopSpeaking, speakMessage]
  );

  const regenerateLastResponse = useCallback(
    async (assistantMessageId = null, options = {}) => {
      if (!activeConversationId || sending) return null;

      stopSpeaking();

      const abortController = new AbortController();
      queryAbortRef.current = abortController;
      pendingDraftTextRef.current = "";

      setMessages((prev) => {
        snapshotBeforeMutationRef.current = prev;
        if (assistantMessageId) {
          const idx = prev.findIndex((m) => m.id === assistantMessageId);
          if (idx !== -1) {
            return prev.slice(0, idx);
          }
        }
        return prev;
      });
      setLatestSuggestions([]);
      setSending(true);

      try {
        const res = await MethodPost(
          `/rag/conversations/${activeConversationId}/regenerate`,
          {
            assistant_message_id: assistantMessageId || undefined,
            page_context: options?.pageContext || undefined,
          },
          { signal: abortController.signal }
        );

        snapshotBeforeMutationRef.current = null;
        const {
          conversation,
          messages: updatedMessages,
          assistant_message: assistantMsg,
          suggestions,
          spoken_text: topLevelSpokenText,
        } = res.data;

        if (conversation?.id) {
          setConversations((prev) => {
            const filtered = prev.filter((c) => c.id !== conversation.id);
            return [conversation, ...filtered];
          });
        }

        if (Array.isArray(updatedMessages)) {
          setMessages(updatedMessages);
        }

        const nextSuggestions = Array.isArray(suggestions)
          ? suggestions
          : Array.isArray(assistantMsg?.suggestions)
            ? assistantMsg.suggestions
            : [];
        setLatestSuggestions(nextSuggestions);

        const enrichedAssistantMsg = assistantMsg
          ? {
              ...assistantMsg,
              spoken_text:
                assistantMsg.spoken_text || topLevelSpokenText || undefined,
            }
          : null;

        if (enrichedAssistantMsg && autoSpeakRef.current) {
          setTimeout(() => {
            speakMessage(enrichedAssistantMsg);
          }, 80);
        }

        return res.data;
      } catch (error) {
        if (isRequestCanceled(error)) {
          return null;
        }
        if (snapshotBeforeMutationRef.current) {
          setMessages(snapshotBeforeMutationRef.current);
          snapshotBeforeMutationRef.current = null;
        }
        const errMsg =
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          "No fue posible regenerar la respuesta.";
        Swal.fire("Error", errMsg, "error");
        return null;
      } finally {
        if (queryAbortRef.current === abortController) {
          queryAbortRef.current = null;
        }
        setSending(false);
      }
    },
    [activeConversationId, sending, stopSpeaking, speakMessage]
  );

  const renameConversation = useCallback(async (conversationId, newTitle) => {
    const clean = String(newTitle || "").trim();
    if (!clean) return;
    try {
      const res = await MethodPatch(`/rag/conversations/${conversationId}`, {
        title: clean,
      });
      const updated = res.data?.conversation;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, title: updated?.title || clean } : c
        )
      );
    } catch (error) {
      Swal.fire("Error", "No se pudo renombrar la conversación.", "error");
    }
  }, []);

  const removeConversation = useCallback(
    async (conversationId) => {
      try {
        await MethodDelete(`/rag/conversations/${conversationId}`);
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setMessages([]);
          setLatestSuggestions([]);
        }
      } catch (error) {
        Swal.fire("Error", "No se pudo eliminar la conversación.", "error");
      }
    },
    [activeConversationId]
  );

  const triggerReindex = useCallback(
    async (force = false) => {
      setReindexing(true);
      try {
        const res = await MethodPost("/rag/reindex", { force });
        const stats = res.data?.stats;
        await fetchStatus();
        Swal.fire({
          icon: "success",
          title: "Índice sincronizado",
          text: stats
            ? `Se procesaron ${stats.total_visits} visitas (${stats.chunks_saved} fragmentos, ${stats.embedded_chunks} con embedding vectorial).`
            : "El índice del asistente se actualizó correctamente.",
          timer: 2800,
          showConfirmButton: false,
        });
      } catch (error) {
        const msg =
          error?.response?.data?.message ||
          "No fue posible sincronizar el índice RAG.";
        Swal.fire("Error", msg, "error");
      } finally {
        setReindexing(false);
      }
    },
    [fetchStatus]
  );

  const executeAgreementAction = useCallback(async (proposal, overrides = {}) => {
    if (!proposal || !proposal.agreement_id) {
      throw new Error("Propuesta de acuerdo inválida.");
    }
    const id = proposal.agreement_id;
    const type = proposal.action_type;

    if (type === "complete") {
      const res = await MethodPost(`/followup-agreements/${id}/complete`, {});
      return res.data;
    }

    if (type === "reschedule") {
      const fecha = String(
        overrides.new_due_date ?? proposal.new_due_date ?? ""
      ).trim();
      const motivo = String(
        overrides.reason ??
          proposal.reason ??
          "Reprogramación confirmada desde Asistente IA"
      ).trim();
      const res = await MethodPost(`/followup-agreements/${id}/reschedule`, {
        fecha_compromiso: fecha,
        motivo_reprogramacion: motivo,
      });
      return res.data;
    }

    if (type === "cancel") {
      const motivo = String(
        overrides.reason ??
          proposal.reason ??
          "Cancelación confirmada desde Asistente IA"
      ).trim();
      const res = await MethodPost(`/followup-agreements/${id}/cancel`, {
        motivo_cancelacion: motivo,
      });
      return res.data;
    }

    throw new Error(`Acción desconocida: ${type}`);
  }, []);

  const downloadVisitPdf = useCallback(async (visitId) => {
    if (!visitId) return;
    const res = await MethodGetPDF(
      `/visitas/${visitId}/pdf`,
      {},
      { responseType: "blob" }
    );
    const blob = new Blob([res.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `visita-${visitId}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }, []);

  const submitMessageFeedback = useCallback(async (messageId, rating) => {
    if (!messageId || !["up", "down"].includes(rating)) return;
    try {
      await MethodPost(`/rag/messages/${messageId}/feedback`, { rating });
    } catch {
      /* feedback silencioso */
    }
  }, []);

  const availableVoices =
    Array.isArray(status?.voices) && status.voices.length > 0
      ? status.voices
      : DEFAULT_VOICES;

  return (
    <RagContext.Provider
      value={{
        status,
        conversations,
        activeConversationId,
        messages,
        latestSuggestions,
        sending,
        loadingConversation,
        reindexing,
        drawerOpen,
        setDrawerOpen,
        autoSpeak,
        setAutoSpeak,
        selectedVoice,
        setSelectedVoice,
        speechRate,
        setSpeechRate,
        availableVoices,
        speakingMessageId,
        isSpeechPaused,
        loadingSpeechMessageId,
        speechEngineMode,
        transcribingAudio,
        restoredDraft,
        consumeRestoredDraft,
        speakMessage,
        togglePauseSpeaking,
        stopSpeaking,
        cancelPendingQuery,
        transcribeVoiceBlob,
        fetchStatus,
        fetchConversations,
        selectConversation,
        startNewConversation,
        sendMessage,
        editSentMessage,
        regenerateLastResponse,
        renameConversation,
        removeConversation,
        triggerReindex,
        executeAgreementAction,
        downloadVisitPdf,
        submitMessageFeedback,
      }}
    >
      {children}
    </RagContext.Provider>
  );
};

export default RagState;
