import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { Volume2 } from 'lucide-react'
import { parseMessage } from '../utils/messageParser'
import ProductCarousel from './ProductCarousel'
import ProductCard from './ProductCard'
import CheckoutCard from './CheckoutCard'
import OrderTracker from './OrderTracker'

function detectLang(text) {
    return /[\u0D80-\u0DFF]/.test(text) ? 'si-LK' : 'en-US'
}

function speak(text) {
    window.speechSynthesis.cancel()
    const lang = detectLang(text)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    utterance.pitch = 1.2
    utterance.lang = lang

    const voices = window.speechSynthesis.getVoices()
    const femaleVoice = voices.find(v =>
        v.lang.startsWith(lang.split('-')[0]) &&
        /female|woman|girl|zira|samantha|moana|karen|victoria|fiona/i.test(v.name)
    ) || voices.find(v => v.lang.startsWith(lang.split('-')[0]))

    if (femaleVoice) utterance.voice = femaleVoice
    window.speechSynthesis.speak(utterance)
}

if (typeof window !== 'undefined') {
    window.speechSynthesis.getVoices()
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices()
}

export default function MessageBubble({ message }) {
    const isUser = message.role === 'user'
    const blocks = isUser ? null : parseMessage(message.content)
    const textContent = blocks ? blocks.filter(b => b.type === 'text').map(b => b.content).join(' ') : ''

    useEffect(() => {
        if (message.autoSpeak && textContent) speak(textContent)
    }, [])

    if (isUser) return (
        <motion.div className="message-row message-row--user"
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
            <div className="bubble bubble--user">{message.content}</div>
        </motion.div>
    )

    return (
        <motion.div className="message-row message-row--agent"
            initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
            <div className="agent-message-group">
                {blocks.map((block, i) => {
                    if (block.type === 'text') return (
                        <div key={i} className="bubble bubble--agent bubble--with-voice">
                            <span>{block.content}</span>
                            <button className="voice-btn" onClick={() => speak(block.content)} title="Read aloud">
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