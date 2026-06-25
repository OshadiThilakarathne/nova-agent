import { ExternalLink, ShoppingCart } from 'lucide-react'

function proxyImage(url) {
    if (!url) return null
    return `/api/image?url=${encodeURIComponent(url)}`
}

export default function ProductCard({ product, large = false }) {
    const price = product.price
        ? `Rs. ${Number(product.price).toLocaleString('en-LK')}`
        : null

    const rawImage =
        product.image_url ||
        product.images?.[0] ||
        product.image ||
        (product.product_id ? `https://cdn.kapruka.com/images/products/${product.product_id}.jpg` : null)

    const imageUrl = proxyImage(rawImage)

    return (
        <div className={`product-card ${large ? 'product-card--large' : ''}`}>
            <div className="product-card__image-wrap">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={product.name}
                        className="product-card__image"
                        loading="lazy"
                        onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.nextSibling.style.display = 'flex'
                        }}
                    />
                ) : null}
                <div
                    className="product-card__image-placeholder"
                    style={{ display: imageUrl ? 'none' : 'flex' }}
                >
                    <ShoppingCart size={24} color="var(--text-muted)" />
                </div>
                {product.in_stock === false && (
                    <span className="product-card__badge">Out of stock</span>
                )}
            </div>

            <div className="product-card__body">
                <p className="product-card__name">{product.name}</p>
                {price && <p className="product-card__price">{price}</p>}
                {product.url && (
                    <a
                        href={product.url}
                        target="_blank"
                        rel="noreferrer"
                        className="product-card__link"
                    >
                        View on Kapruka
                        <ExternalLink size={11} />
                    </a>
                )}
            </div>
        </div>
    )
}