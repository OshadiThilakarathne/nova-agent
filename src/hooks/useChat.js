import { useState, useCallback } from 'react'

const WELCOME = {
    role: 'assistant',
    content: `ආයුබෝවන්! 👋 I'm Nova, your Kapruka shopping assistant. What are you looking for today?`,
    id: 'welcome',
}

export function useChat() {
    const [messages, setMessages] = useState([WELCOME])
    const [isLoading, setIsLoading] = useState(false)

    const sendMessage = useCallback(async (text) => {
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