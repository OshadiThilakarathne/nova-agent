import { Package, CheckCircle, Truck, Clock, MapPin } from 'lucide-react'

const STATUS_ICONS = {
    delivered: CheckCircle,
    'out for delivery': Truck,
    shipped: Truck,
    processing: Package,
    pending: Clock,
    default: Package,
}

function getIcon(status = '') {
    const key = Object.keys(STATUS_ICONS).find((k) =>
        status.toLowerCase().includes(k)
    )
    return STATUS_ICONS[key] || STATUS_ICONS.default
}

export default function OrderTracker({ data }) {
    if (!data) return null

    const { order_number, status, recipient, events = [], items = [] } = data
    const StatusIcon = getIcon(status)
    const isDelivered = status?.toLowerCase().includes('deliver')

    return (
        <div className="tracker-card">
            <div className="tracker-header">
                <div className="tracker-status-row">
                    <StatusIcon size={18} className={isDelivered ? 'icon-green' : 'icon-orange'} />
                    <div>
                        <div className="tracker-order-num">Order {order_number}</div>
                        <div className="tracker-status">{status}</div>
                    </div>
                </div>
                {recipient && (
                    <div className="tracker-recipient">
                        <MapPin size={12} />
                        <span>{recipient}</span>
                    </div>
                )}
            </div>

            {items.length > 0 && (
                <div className="tracker-items">
                    {items.map((item, i) => (
                        <div key={i} className="tracker-item">
                            <span className="tracker-item-name">{item.name || item}</span>
                            {item.quantity && (
                                <span className="tracker-item-qty">×{item.quantity}</span>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {events.length > 0 && (
                <div className="tracker-timeline">
                    {events.map((event, i) => (
                        <div key={i} className={`timeline-event ${i === 0 ? 'latest' : ''}`}>
                            <div className="timeline-dot" />
                            <div className="timeline-content">
                                <div className="timeline-desc">{event.description || event.status}</div>
                                {event.timestamp && (
                                    <div className="timeline-time">{event.timestamp}</div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}