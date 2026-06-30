import { motion } from 'framer-motion'

const PROMPTS = [
    { label: '🎂 Birthday cakes' },
    { label: '🌸 Flower bouquets' },
    { label: '📱 Phones' },
    { label: '🎁 Gift ideas' },
]

export default function SuggestedPrompts({ onSelect }) {
    return (
        <div className="suggested-prompts">
            <p className="suggested-prompts__label">Try asking:</p>
            <div className="suggested-prompts__grid">
                {PROMPTS.map((prompt, i) => (
                    <motion.button
                        key={i}
                        className="prompt-chip"
                        onClick={() => onSelect(prompt.label.replace(/^\S+\s/, ''))}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07, duration: 0.2 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        {prompt.label}
                    </motion.button>
                ))}
            </div>
        </div>
    )
}