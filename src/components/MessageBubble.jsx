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

function getBestVoice(isSinhala) {
    const voices = window.speechSynthesis.getVoices()

    if (isSinhala) {
        const sinhalaVoice = voices.find(v => v.lang.startsWith('si'))
        if (sinhalaVoice) return { voice: sinhalaVoice, lang: 'si-LK' }
    }

    // Priority female voices — exact names from your browser
    const femalePreference = [
        'Google UK English Female',
        'Microsoft Zira',
    ]

    for (const name of femalePreference) {
        const voice = voices.find(v => v.name === name)
        if (voice) return { voice, lang: voice.lang }
    }

    return { voice: voices[0] || null, lang: 'en-US' }
}

function speak(text) {
    window.speechSynthesis.cancel()
    const isSinhala = detectSinhala(text)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.2

    const doSpeak = () => {
        const { voice, lang } = getBestVoice(isSinhala)
        if (voice) utterance.voice = voice
        utterance.lang = lang
        window.speechSynthesis.speak(utterance)
    }

    if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.onvoiceschanged = null
            doSpeak()
        }
    } else {
        doSpeak()
    }
}

export default function MessageBubble({ message }) {
    const isUser = message.role === 'user'
    const blocks = isUser ? null : parseMessage(message.content)
    const textContent = blocks
        ? blocks.filter(b => b.type === 'text').map(b => b.content).join(' ')
        : ''

    useEffect(() => {
        if (message.autoSpeak && textContent) {
            setTimeout(() => speak(textContent), 300)
        }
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
                                onClick={() => {
                                    window.speechSynthesis.cancel()
                                    setTimeout(() => speak(block.content), 100)
                                }}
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