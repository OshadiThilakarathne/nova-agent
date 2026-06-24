import { Package, CheckCircle, Clock } from 'lucide-react'

export default function OrderTracker({ data }) {
    return (
        <div className="tracker-card">
            <div className="tracker-card__header">
                <Package size={18} />
                <span>Order #{data.order_number}</span>
            </div>

            {data.status && (
                <div className="tracker-card__status">
                    <CheckCircle size={14} color="var(--accent-mint)" />
                    <span>{data.status}</span>
                </div>
            )}

            {data.events?.length > 0 && (
                <div className="tracker-card__timeline">
                    {data.events.map((e, i) => (
                        <div key={i} className="tracker-card__event">
                            <div className="tracker-card__event-dot" />
                            <div>
                                <span className="tracker-card__event-time">
                                    <Clock size={10} /> {e.timestamp}
                                </span>
                                <span className="tracker-card__event-desc">
                                    {e.description}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}