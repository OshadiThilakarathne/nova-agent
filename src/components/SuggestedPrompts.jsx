import { motion } from 'framer-motion'

const PROMPTS = [
    {
        label: 'n Birthday cakes',
        text: 'Show me birthday cakes under Rs. 3000'
    },
    {
        label: 'n Flower bouquets',
        text: 'What flower bouquets do you have?'
    },
    {
        label: 'n Phones',
        text: 'Show me smartphones under Rs. 50000'
    },
    {
        label: 'n Gift ideas',
        text: 'I need a gift for my mother, budget Rs. 5000'
    }
]

export default function SuggestedPrompts({ onSelect }) {
    return (
        <div className="suggested-prompts">
            <p className="suggested-prompts__label">Try asking:</p>

            <div className="suggested-prompts__grid">
                {PROMPTS.map((p, i) => (
                    <motion.button
                        key={i}
                        className="prompt-chip"
                        onClick={() => onSelect(p.text)}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        {p.label}
                    </motion.button>
                ))}
            </div>
        </div>
    )
}