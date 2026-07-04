import { motion } from 'framer-motion'

const CATEGORIES = [
    { label: 'Cakes', emoji: '🎂', text: 'Show me birthday cakes' },
    { label: 'Flowers', emoji: '🌸', text: 'Show me flower bouquets' },
    { label: 'Electronics', emoji: '📱', text: 'Show me electronics' },
    { label: 'Chocolates', emoji: '🍫', text: 'Show me chocolates and sweets' },
    { label: 'Gift Sets', emoji: '🎁', text: 'Show me combo gift sets' },
    { label: 'Clothing', emoji: '👗', text: 'Show me clothing' },
    { label: 'Fruits', emoji: '🍇', text: 'Show me fresh fruit hampers' },
    { label: 'Toys', emoji: '🧸', text: 'Show me toys and kids gifts' },
    { label: 'Jewellery', emoji: '💍', text: 'Show me jewellery and watches' },
    { label: 'Cosmetics', emoji: '💄', text: 'Show me cosmetics and perfumes' },
]

export default function SuggestedPrompts({ onSelect }) {
    return (
        <div className="suggested-prompts">
            <p className="suggested-prompts__label">Browse categories</p>
            <div className="suggested-prompts__grid">
                {CATEGORIES.map((cat, i) => (
                    <motion.button
                        key={i}
                        className="prompt-chip"
                        onClick={() => onSelect(cat.text)}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04, duration: 0.2 }}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.97 }}
                    >
                        <span className="prompt-chip__emoji">{cat.emoji}</span>
                        <span>{cat.label}</span>
                    </motion.button>
                ))}
            </div>
        </div>
    )
}