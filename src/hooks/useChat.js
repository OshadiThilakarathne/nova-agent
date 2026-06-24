import { useState, useCallback } from 'react'

const WELCOME_MESSAGE = {
    role: 'assistant',
    content: `ආයුබෝවන්! 👋 I'm Kade, your Kapruka shopping assistant.

What are you looking for today? I can help you find gifts, cakes, electronics, groceries — anything on Kapruka. Or just tell me the occasion and I'll suggest something.`,
    id: 'welcome',
}

export function useChat() {
    const [messages, setMessages] = useState([WELCOME_MESSAGE])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState(null)

    const sendMessage = useCallback(
        async (text) => {
            if (!text.trim() || isLoading) return

            setError(null)

            const userMessage = {
                role: 'user',
                content: text.trim(),
                id: `user-${Date.now()}`,
            }

            setMessages((prev) => [...prev, userMessage])
            setIsLoading(true)

            // Build the history to send to the API
            // Remove the local `id` field — the Anthropic API doesn't want it
            const history = [...messages, userMessage].map(({ role, content }) => ({
                role,
                content,
            }))

            try {
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: history }),
                })

                if (!response.ok) {
                    throw new Error(`API error: ${response.status}`)
                }

                const data = await response.json()

                if (data.error) {
                    throw new Error(data.error)
                }

                setMessages((prev) => [
                    ...prev,
                    {
                        role: 'assistant',
                        content: data.message,
                        id: `assistant-${Date.now()}`,
                    },
                ])
            } catch (err) {
                console.error('Chat error:', err)
                setError('Something went wrong. Please try again.')
                setMessages((prev) => [
                    ...prev,
                    {
                        role: 'assistant',
                        content: 'Sorry, I ran into a problem. Give it another try.',
                        id: `error-${Date.now()}`,
                    },
                ])
            } finally {
                setIsLoading(false)
            }
        },
        [messages, isLoading]
    )

    const clearChat = useCallback(() => {
        setMessages([WELCOME_MESSAGE])
        setError(null)
    }, [])

    return { messages, sendMessage, isLoading, error, clearChat }
}