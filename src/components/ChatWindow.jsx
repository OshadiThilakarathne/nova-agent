import { useRef, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, RotateCcw } from 'lucide-react'
import { useChat } from '../hooks/useChat'
import MessageBubble from './MessageBubble'
import TypingIndicator from './TypingIndicator'
import SuggestedPrompts from './SuggestedPrompts'

export default function ChatWindow() {
    const { messages, sendMessage, isLoading, clearChat } = useChat()
    const [input, setInput] = useState('')
    const [lang, setLang] = useState('en')
    const bottomRef = useRef(null)
    const textareaRef = useRef(null)
    const showPrompts = messages.length === 1

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isLoading])

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height =
                Math.min(textareaRef.current.scrollHeight, 120) + 'px'
        }
    }, [input])

    const handleSend = () => {
        const text = input.trim()
        if (!text || isLoading) return
        setInput('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        sendMessage(text)
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    return (
        <div className="chat-window">
            <header className="chat-header">
                <div className="chat-header__left">
                    <div className="agent-avatar">K</div>
                    <div>
                        <h1 className="agent-name">Kade</h1>
                        <span className="agent-tagline">Kapruka Shopping Assistant</span>
                    </div>
                </div>
                <div className="chat-header__right">
                    <button
                        className="header-btn"
                        onClick={() => setLang((l) => (l === 'en' ? 'si' : 'en'))}
                    >
                        {lang === 'en' ? 'සිංහල' : 'English'}
                    </button>
                    <button
                        className="header-btn header-btn--icon"
                        onClick={clearChat}
                        title="Start over"
                    >
                        <RotateCcw size={15} />
                    </button>
                </div>
            </header>

            <main className="messages-area">
                <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                        <MessageBubble key={msg.id} message={msg} />
                    ))}
                    {showPrompts && (
                        <motion.div
                            key="prompts"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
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
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    placeholder={
                        lang === 'si'
                            ? 'කුමක් හොයනවාද?'
                            : 'Ask me anything — gifts, groceries, gadgets...'
                    }
                />
                <button
                    className="send-btn"
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                >
                    <Send size={17} />
                </button>
            </footer>
        </div>
    )
}