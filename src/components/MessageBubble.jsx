import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { Volume2 } from 'lucide-react'
import { parseMessage } from '../utils/messageParser'
import ProductCarousel from './ProductCarousel'
import ProductCard from './ProductCard'
import CheckoutCard from './CheckoutCard'
import OrderTracker from './OrderTracker'

function detectSinhala(text) {
    return /[\u0D80-\u0DFF]/.test(text)
}

function getFemaleVoice(lang) {
    const voices = window.speechSynthesis.getVoices()
    // Try to find a female voice for the language
    const femaleKeywords = ['female', 'woman', 'girl', 'zira', 'hazel', 'susan', 'karen', 'samantha', 'victoria', 'moira', 'fiona']
    const langVoices = voices.filter(v => v.lang.startsWith(lang))
    const femaleVoice = langVoices.find(v =>
        femaleKeywords.some(k => v.name.toLowerCase().includes(k))
    )
    return femaleVoice || langVoices[0] || voices.find(v => v.lang.startsWith('en')) || null
}

function speak(text) {
    window.speechSynthesis.cancel()
    const isSinhala = detectSinhala(text)
    const lang = isSinhala ? 'si' : 'en'

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.05
    utterance.pitch = 1.1

    // Load voices and pick female
    const trySpeak = () => {
        const voice = getFemaleVoice(lang)
        if (voice) utterance.voice = voice
        utterance.lang = isSinhala ? 'si-LK' : 'en-US'
        window.speechSynthesis.speak(utterance)
    }

    // Voices may not be loaded yet
    if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = trySpeak
    } else {
        trySpeak()
    }
}

export default function MessageBubble({ message }) {
    const isUser = message.role === 'user'
    const blocks = isUser ? null : parseMessage(message.content)
    const textContent = blocks
        ? blocks.filter(b => b.type === 'text').map(b => b.content).join(' ')
        : ''

    useEffect(() => {
        if (message.autoSpeak && textContent) speak(textContent)
    }, [])

    if (isUser) return (
        <motion.div
            className="message-row message-row--user"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
        >
            <div className="bubble bubble--user">{message.content}</div>
        </motion.div>
    )

    return (
        <motion.div
            className="message-row message-row--agent"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
        >
            <div className="agent-message-group">
                {blocks.map((block, i) => {
                    if (block.type === 'text') return (
                        <div key={i} className="bubble bubble--agent bubble--with-voice">
                            <span>{block.content}</span>
                            <button
                                className="voice-btn"
                                onClick={() => speak(block.content)}
                                title="Read aloud"
                                aria-label="Read message aloud"
                            >
                                <Volume2 size={13} />
                            </button>
                        </div>
                    )
                    if (block.type === 'products') return <ProductCarousel key={i} products={block.content} />
                    if (block.type === 'product') return <ProductCard key={i} product={block.content} large />
                    if (block.type === 'checkout') return <CheckoutCard key={i} data={block.content} />
                    if (block.type === 'tracking') return <OrderTracker key={i} data={block.content} />
                    return null
                })}
            </div>
        </motion.div>
    )
}