import { useState, useCallback } from 'react'

const WELCOME = {
    role: 'assistant',
    content: `ආයුබෝවන්! 👋 I'm Nyx, your Kapruka shopping assistant. What are you looking for today?`,
    id: 'welcome',
}

function speakText(text) {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.05
    utterance.pitch = 1
    utterance.lang = 'en-US'
    window.speechSynthesis.speak(utterance)
}

export function useChat() {
    const [messages, setMessages] = useState([WELCOME])
    const [isLoading, setIsLoading] = useState(false)

    const sendMessage = useCallback(async (text, autoSpeak = false) => {
        if (!text.trim() || isLoading) return
        const userMsg = { role: 'user', content: text.trim(), id: `u-${Date.now()}` }
        setMessages(prev => [...prev, userMsg])
        setIsLoading(true)
        const history = [...messages, userMsg].map(({ role, content }) => ({ role, content }))

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history }),
            })
            const data = await res.json()
            const assistantMsg = {
                role: 'assistant',
                content: data.message,
                id: `a-${Date.now()}`,
                autoSpeak,
            }
            setMessages(prev => [...prev, assistantMsg])
            if (autoSpeak && data.message) {
                const plainText = data.message.replace(/```[\s\S]*?```/g, '').trim()
                speakText(plainText)
            }
        } catch {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: 'Sorry, something went wrong. Please try again.',
                id: `e-${Date.now()}`,
            }])
        } finally {
            setIsLoading(false)
        }
    }, [messages, isLoading])

    const clearChat = useCallback(() => setMessages([WELCOME]), [])
    return { messages, sendMessage, isLoading, clearChat }
}