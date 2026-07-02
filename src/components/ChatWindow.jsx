import { useRef, useEffect, useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, RotateCcw, Mic, MicOff } from 'lucide-react'
import { useChat } from '../hooks/useChat'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import SuggestedPrompts from './SuggestedPrompts'

export default function ChatWindow() {
    const { messages, sendMessage, isLoading, clearChat } = useChat()
    const [input, setInput] = useState('')
    const [lang, setLang] = useState('en')
    const [listening, setListening] = useState(false)
    const bottomRef = useRef(null)
    const textareaRef = useRef(null)
    const recognitionRef = useRef(null)
    const showPrompts = messages.length === 1

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isLoading])

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px'
        }
    }, [input])

    const handleSend = () => {
        const text = input.trim()
        if (!text || isLoading) return
        setInput('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        sendMessage(text)
    }

    const handleKeyDown = e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
    }

    const toggleMic = useCallback(() => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SR) { alert('Voice not supported in this browser. Use Chrome.'); return }

        if (listening) {
            recognitionRef.current?.stop()
            setListening(false)
            return
        }

        const recognition = new SR()
        recognition.lang = lang === 'si' ? 'si-LK' : 'en-US'
        recognition.interimResults = false
        recognition.maxAlternatives = 1

        recognition.onresult = (e) => {
            const transcript = e.results[0][0].transcript
            setListening(false)
            sendMessage(transcript, true) // true = autoSpeak
        }

        recognition.onerror = () => setListening(false)
        recognition.onend = () => setListening(false)

        recognitionRef.current = recognition
        recognition.start()
        setListening(true)
    }, [listening, lang, sendMessage])

    return (
        <div className="chat-window">
            <header className="chat-header">
                <div className="chat-header__left">
                    <div className="agent-mark">
                        <div className="agent-mark__ring" />
                        <svg viewBox="0 0 40 40" className="agent-mark__svg">
                            <defs>
                                <linearGradient id="hexGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#00d4ff" />
                                    <stop offset="100%" stopColor="#7c3aed" />
                                </linearGradient>
                            </defs>
                            <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" className="agent-mark__hex" />
                            <text x="20" y="26" textAnchor="middle" className="agent-mark__letter">K</text>
                        </svg>
                    </div>
                    <div className="agent-identity">
                        <h1 className="agent-name">Kade</h1>
                        <span className="status-badge">
                            <span className="status-dot" />
                            Kapruka Shopping Assistant
                        </span>
                    </div>
                </div>
                <div className="chat-header__right">
                    <div className="lang-toggle" role="group" aria-label="Language">
                        <button
                            className={`lang-toggle__btn ${lang === 'en' ? 'lang-toggle__btn--active' : ''}`}
                            onClick={() => setLang('en')}
                        >
                            EN
                        </button>
                        <button
                            className={`lang-toggle__btn ${lang === 'si' ? 'lang-toggle__btn--active' : ''}`}
                            onClick={() => setLang('si')}
                        >
                            සිං
                        </button>
                        <div
                            className="lang-toggle__pill"
                            style={{ transform: `translateX(${lang === 'si' ? 100 : 0}%)` }}
                        />
                    </div>
                    <button className="header-btn header-btn--icon" onClick={clearChat} title="Start over">
                        <RotateCcw size={15} />
                    </button>
                </div>
            </header>

            <main className="messages-area">
                <AnimatePresence initial={false}>
                    {messages.map(msg => <MessageBubble key={msg.id} message={msg} />)}
                    {showPrompts && (
                        <motion.div key="prompts" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <SuggestedPrompts onSelect={sendMessage} />
                        </motion.div>
                    )}
                    {isLoading && <TypingIndicator key="typing" />}
                </AnimatePresence>
                <div ref={bottomRef} />
            </main>

            <footer className="input-area">
                <textarea
                    ref={textareaRef}
                    className="chat-input"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    placeholder={lang === 'si' ? 'මොනවද හොයන්නේ?' : 'Ask me anything — gifts, groceries, gadgets...'}
                />
                <button
                    className={`mic-btn ${listening ? 'mic-btn--active' : ''}`}
                    onClick={toggleMic}
                    title={listening ? 'Stop listening' : 'Speak'}
                >
                    {listening ? <MicOff size={17} /> : <Mic size={17} />}
                </button>
                <button className="send-btn" onClick={handleSend} disabled={!input.trim() || isLoading}>
                    <Send size={17} />
                </button>
            </footer>
        </div>
    )
}