import { motion } from 'framer-motion'

export default function TypingIndicator() {
    return (
        <motion.div
            className="message-row message-row--agent"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
        >
            <div className="typing-bubble">
                <span className="typing-label">Nova is searching</span>
                <div className="typing-dots">
                    {[0, 1, 2].map((i) => (
                        <motion.span
                            key={i}
                            className="typing-dot"
                            animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1, 0.8] }}
                            transition={{
                                duration: 1.1,
                                repeat: Infinity,
                                delay: i * 0.18,
                                ease: 'easeInOut',
                            }}
                        />
                    ))}
                </div>
            </div>
        </motion.div>
    )
}