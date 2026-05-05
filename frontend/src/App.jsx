import { useState, useEffect, useRef, useCallback } from 'react'

const API = '/api'

const styles = {
  body: {
    margin: 0, minHeight: '100vh', background: '#000d1a',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', fontFamily: "'Rajdhani', sans-serif",
    color: '#00d4ff', overflow: 'hidden', position: 'relative',
  },
  grid: {
    position: 'fixed', inset: 0, opacity: 0.05,
    backgroundImage: 'linear-gradient(#00d4ff 1px, transparent 1px), linear-gradient(90deg, #00d4ff 1px, transparent 1px)',
    backgroundSize: '50px 50px', pointerEvents: 'none',
  },
  title: {
    fontFamily: "'Orbitron', sans-serif", fontSize: '3rem',
    letterSpacing: '0.5rem', textShadow: '0 0 30px #00d4ff, 0 0 60px #00d4ff',
    marginBottom: '0.5rem', animation: 'pulse 3s ease-in-out infinite',
  },
  subtitle: { fontSize: '0.9rem', letterSpacing: '0.3rem', opacity: 0.6, marginBottom: '3rem' },
  orbContainer: {
    width: 200, height: 200, display: 'flex', alignItems: 'center',
    justifyContent: 'center', position: 'relative', marginBottom: '2rem', cursor: 'pointer',
  },
  orbRing: (active) => ({
    position: 'absolute', borderRadius: '50%', border: `2px solid #00d4ff`,
    animation: active ? 'spin 3s linear infinite' : 'none',
    opacity: active ? 1 : 0.3,
  }),
  orb: (active, listening) => ({
    width: 100, height: 100, borderRadius: '50%',
    background: listening
      ? 'radial-gradient(circle, #ff4444 0%, #aa0000 70%)'
      : active
      ? 'radial-gradient(circle, #00d4ff 0%, #0044aa 70%)'
      : 'radial-gradient(circle, #004466 0%, #001122 70%)',
    boxShadow: listening
      ? '0 0 40px #ff4444, 0 0 80px #ff000066'
      : active
      ? '0 0 40px #00d4ff, 0 0 80px #00d4ff66'
      : '0 0 20px #00446666',
    transition: 'all 0.3s ease', zIndex: 1,
  }),
  status: {
    fontSize: '1rem', letterSpacing: '0.2rem', marginBottom: '1.5rem',
    minHeight: '1.5rem', textAlign: 'center',
  },
  chatBox: {
    width: '90%', maxWidth: 700, maxHeight: 300,
    overflowY: 'auto', marginBottom: '1.5rem',
    border: '1px solid #00d4ff33', borderRadius: 8,
    padding: '1rem', background: '#00d4ff08',
  },
  message: (role) => ({
    marginBottom: '1rem', padding: '0.75rem 1rem',
    borderRadius: 6, lineHeight: 1.6, fontSize: '0.95rem',
    background: role === 'user' ? '#00d4ff15' : '#ffffff08',
    borderLeft: `3px solid ${role === 'user' ? '#00d4ff' : '#ffffff44'}`,
  }),
  roleLabel: (role) => ({
    fontSize: '0.7rem', letterSpacing: '0.2rem',
    color: role === 'user' ? '#00d4ff' : '#aaaaaa',
    marginBottom: '0.3rem', fontFamily: "'Orbitron', sans-serif",
  }),
  controls: { display: 'flex', gap: '1rem', marginBottom: '1rem' },
  btn: (color) => ({
    padding: '0.6rem 1.5rem', border: `1px solid ${color}`,
    background: 'transparent', color, cursor: 'pointer',
    borderRadius: 4, fontFamily: "'Rajdhani', sans-serif",
    fontSize: '0.85rem', letterSpacing: '0.15rem',
    transition: 'all 0.2s', fontWeight: 600,
  }),
  inputRow: { display: 'flex', gap: '0.5rem', width: '90%', maxWidth: 700 },
  input: {
    flex: 1, padding: '0.8rem 1rem',
    background: '#00d4ff08', border: '1px solid #00d4ff44',
    color: '#00d4ff', borderRadius: 4, fontSize: '1rem',
    fontFamily: "'Rajdhani', sans-serif", outline: 'none',
  },
}

export default function App() {
  const [status, setStatus] = useState('SYSTEM STANDBY')
  const [messages, setMessages] = useState([])
  const [listening, setListening] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [audioEnabled, setAudioEnabled] = useState(false)
  const recognitionRef = useRef(null)
  const chatEndRef = useRef(null)
  const audioRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const css = `
      @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.7} }
      @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
      @keyframes spin-reverse { from{transform:rotate(360deg)} to{transform:rotate(0deg)} }
      * { box-sizing: border-box; }
      body { margin: 0; background: #000d1a; }
      ::-webkit-scrollbar { width: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #00d4ff44; border-radius: 2px; }
    `
    const el = document.createElement('style')
    el.textContent = css
    document.head.appendChild(el)
  }, [])

  const browserSpeak = useCallback((text) => {
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.lang = 'ko-KR'
    utt.rate = 1.0
    utt.pitch = 0.9
    window.speechSynthesis.speak(utt)
  }, [])

  const speak = useCallback(async (text) => {
    if (!audioEnabled) return
    try {
      const res = await fetch(`${API}/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await res.json()
      // ElevenLabs 없으면 브라우저 TTS 사용
      if (data.use_browser_tts) {
        browserSpeak(data.text)
        return
      }
      if (!res.ok) return
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      if (audioRef.current) {
        audioRef.current.src = url
        await audioRef.current.play()
      }
    } catch (e) {
      console.error('TTS error:', e)
      browserSpeak(text)
    }
  }, [audioEnabled, browserSpeak])

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || processing) return
    setProcessing(true)
    setStatus('PROCESSING...')
    setMessages(prev => [...prev, { role: 'user', content: text }])

    try {
      const res = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      const data = await res.json()
      const reply = data.response || data.error || 'Error'
      setMessages(prev => [...prev, { role: 'jarvis', content: reply }])
      setStatus('ONLINE')
      await speak(reply)
    } catch (e) {
      setStatus('CONNECTION ERROR')
      setMessages(prev => [...prev, { role: 'jarvis', content: '서버에 연결할 수 없습니다.' }])
    } finally {
      setProcessing(false)
    }
  }, [processing, speak])

  const startListening = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Chrome 브라우저를 사용해주세요. (Web Speech API 필요)')
      return
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SR()
    recognition.lang = 'ko-KR'
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onstart = () => { setListening(true); setStatus('LISTENING...') }
    recognition.onend = () => { setListening(false); setStatus('ONLINE') }
    recognition.onerror = (e) => { setListening(false); setStatus(`ERROR: ${e.error}`) }
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      sendMessage(transcript)
    }
    recognitionRef.current = recognition
    recognition.start()
  }, [sendMessage])

  const stopListening = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const handleReset = async () => {
    await fetch(`${API}/reset`, { method: 'POST' })
    setMessages([])
    setStatus('MEMORY CLEARED')
    setTimeout(() => setStatus('ONLINE'), 1500)
  }

  const handleTextSend = (e) => {
    e.preventDefault()
    if (textInput.trim()) {
      sendMessage(textInput)
      setTextInput('')
    }
  }

  const enableAudio = () => {
    setAudioEnabled(true)
    setStatus('ONLINE — VOICE ENABLED')
  }

  return (
    <div style={styles.body}>
      <div style={styles.grid} />
      <audio ref={audioRef} />

      <div style={styles.title}>J.A.R.V.I.S.</div>
      <div style={styles.subtitle}>JUST A RATHER VERY INTELLIGENT SYSTEM</div>

      {/* 중앙 오브 */}
      <div style={styles.orbContainer} onClick={listening ? stopListening : startListening}>
        <div style={{ ...styles.orbRing(processing||listening), width: 180, height: 180 }} />
        <div style={{ ...styles.orbRing(processing||listening), width: 155, height: 155, animation: 'spin-reverse 5s linear infinite', animationPlayState: (processing||listening) ? 'running' : 'paused', opacity: (processing||listening) ? 0.5 : 0.2 }} />
        <div style={styles.orb(true, listening)} />
      </div>

      <div style={styles.status}>
        {status}
      </div>

      {/* 오디오 활성화 (처음 한 번) */}
      {!audioEnabled && (
        <button style={styles.btn('#ffaa00')} onClick={enableAudio}>
          🔊 ACTIVATE AUDIO
        </button>
      )}

      {/* 채팅 히스토리 */}
      {messages.length > 0 && (
        <div style={styles.chatBox}>
          {messages.map((m, i) => (
            <div key={i} style={styles.message(m.role)}>
              <div style={styles.roleLabel(m.role)}>
                {m.role === 'user' ? '▶ YOU' : '◆ JARVIS'}
              </div>
              {m.content}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      )}

      {/* 컨트롤 */}
      <div style={styles.controls}>
        <button
          style={styles.btn(listening ? '#ff4444' : '#00d4ff')}
          onClick={listening ? stopListening : startListening}
          disabled={processing}
        >
          {listening ? '⬛ STOP' : '🎤 SPEAK'}
        </button>
        <button style={styles.btn('#888888')} onClick={handleReset}>
          ↺ RESET
        </button>
      </div>

      {/* 텍스트 입력 */}
      <form style={styles.inputRow} onSubmit={handleTextSend}>
        <input
          style={styles.input}
          value={textInput}
          onChange={e => setTextInput(e.target.value)}
          placeholder="또는 텍스트로 입력하세요..."
          disabled={processing}
        />
        <button style={styles.btn('#00d4ff')} type="submit" disabled={processing}>
          SEND
        </button>
      </form>

      <div style={{ marginTop: '1rem', fontSize: '0.7rem', opacity: 0.3, letterSpacing: '0.15rem' }}>
        오브 클릭 또는 SPEAK 버튼으로 음성 입력
      </div>
    </div>
  )
}
