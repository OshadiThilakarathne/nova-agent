import { useState, useCallback } from 'react'

const WELCOME = {
    role: 'assistant',
    content: `ආයුබෝවන්! 👋 I'm Kade, your Kapruka shopping assistant. What are you looking for today? I can help with gifts, cakes, electronics, groceries — anything on Kapruka.`,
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
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: data.message,
                id: `a-${Date.now()}`,
                autoSpeak,
            }])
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