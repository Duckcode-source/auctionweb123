import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { localizedLots, localizedProductDetails, supportedLanguages, translations } from './i18n.js'
import { api } from './lib/api.js'
import { getSocket } from './lib/socket.js'
import { useAuth } from './context/AuthContext.jsx'
import './App.css'

const lots = [
  {
    id: 1,
    title: 'Heritage Automatic, 1968',
    category: 'Watches',
    image:
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=85',
    currentBid: 1240,
    bids: 18,
    endsIn: '02h 14m',
    seller: 'Morrow & Co.',
    badge: 'FEATURED',
    condition: 'Vintage · Excellent · 1968',
  },
  {
    id: 2,
    title: 'Leica M6, Classic Black',
    category: 'Cameras',
    image:
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=85',
    currentBid: 890,
    bids: 12,
    endsIn: '04h 38m',
    seller: 'Analog Archive',
    condition: 'Very good · 1992',
  },
  {
    id: 3,
    title: 'Sculptural Lounge Chair',
    category: 'Home & Design',
    image:
      'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85',
    currentBid: 675,
    bids: 9,
    endsIn: '01h 06m',
    seller: 'Form Objects',
    condition: 'Restored · 1974',
    badge: 'ENDING SOON',
  },
  {
    id: 4,
    title: 'Still Life No. 04, Original',
    category: 'Art & Prints',
    image:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=900&q=85',
    currentBid: 420,
    bids: 7,
    endsIn: '06h 52m',
    seller: 'Atelier June',
    condition: 'Original · Signed',
  },
  {
    id: 5,
    title: 'Mini Jodie, Intrecciato',
    category: 'Jewelry & Style',
    image:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
    currentBid: 530,
    bids: 15,
    endsIn: '03h 27m',
    seller: 'The Edit Room',
    condition: 'Excellent · 2021',
  },
  {
    id: 6,
    title: 'Tapered Brass Table Lamp',
    category: 'Home & Design',
    image:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
    currentBid: 285,
    bids: 6,
    endsIn: '08h 11m',
    seller: 'Form Objects',
    condition: 'Vintage · 1970s',
  },
  {
    id: 7,
    title: 'The Velvet Underground, LP',
    category: 'Collectibles',
    image:
      'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=900&q=85',
    currentBid: 165,
    bids: 11,
    endsIn: '05h 03m',
    seller: 'Needle Drop',
    condition: 'First pressing · 1967',
  },
  {
    id: 8,
    title: 'Hand-thrown Stoneware Vase',
    category: 'Art & Prints',
    image:
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=85',
    currentBid: 210,
    bids: 4,
    endsIn: '09h 46m',
    seller: 'Atelier June',
    condition: 'One of one · 2023',
  },
]

const categories = [
  { name: 'All lots', icon: 'grid', count: '248' },
  { name: 'Watches', icon: 'watch', count: '36' },
  { name: 'Art & Prints', icon: 'frame', count: '52' },
  { name: 'Cameras', icon: 'camera', count: '24' },
  { name: 'Jewelry & Style', icon: 'gem', count: '48' },
  { name: 'Home & Design', icon: 'chair', count: '61' },
  { name: 'Collectibles', icon: 'sparkles', count: '27' },
]

const favoriteStorageKey = 'found-saved-lots'
const auctionStorageKey = 'found-demo-auction-state'
const createdLotsStorageKey = 'found-created-lots'
const minimumBidIncrement = 25

const productDetails = {
  1: {
    description:
      'A quietly confident piece of watchmaking from the late sixties. Its clean silver dial, considered proportions, and dependable automatic movement make it as easy to wear every day as it is to pass down.',
    story:
      'Carefully sourced from a private collection and inspected by our watch specialist. The movement was checked and regulated before listing.',
    material: 'Stainless steel, automatic movement',
    dimensions: '36 mm case · 18 mm lug width',
    origin: 'Switzerland · circa 1968',
    includes: 'Watch, presentation box, condition report',
    image:
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1100&q=85',
  },
  2: {
    description:
      'A dependable classic for the photographer who likes to slow down. This black rangefinder is mechanically sound, beautifully tactile, and ready to make another set of memories.',
    story:
      'Sourced from a working photographer. The body has been cleaned and the shutter speeds and rangefinder have been checked by an independent camera technician.',
    material: 'Black-finish brass and magnesium alloy',
    dimensions: '138 × 77 × 38 mm · 560 g',
    origin: 'Germany · 1992',
    includes: 'Camera body, body cap, technician report',
    image:
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1100&q=85',
  },
  3: {
    description:
      'An inviting sculptural silhouette with the honest character of well-loved wood. This lounge chair has been thoughtfully restored, keeping its original lines while making it ready for everyday use.',
    story:
      'Found in a Copenhagen estate and restored by Form Objects. The frame is stable, the joints have been tightened, and the upholstery is a natural, durable linen blend.',
    material: 'Solid oak, natural linen upholstery',
    dimensions: '76 × 71 × 74 cm · seat height 40 cm',
    origin: 'Denmark · circa 1974',
    includes: 'Restored lounge chair, care guide',
    image:
      'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1100&q=85',
  },
  4: {
    description:
      'A thoughtful original still life with a soft, considered palette. The artist’s hand remains visible in every brushstroke, giving this one-of-a-kind work a warmth that a print simply cannot reproduce.',
    story:
      'Purchased directly from the artist’s studio. Signed on the reverse and accompanied by a note about the work.',
    material: 'Oil on canvas',
    dimensions: '40 × 50 cm · unframed',
    origin: 'France · 2022',
    includes: 'Original artwork, signed certificate',
    image:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1100&q=85',
  },
  5: {
    description:
      'Soft, sculptural, and made to be carried everywhere. The signature woven leather gives this compact bag its lovely texture, while the roomy interior is just right for everyday essentials.',
    story:
      'Authenticated by The Edit Room’s accessories specialist. It has been gently cared for and retains its original shape.',
    material: 'Woven nappa leather',
    dimensions: '22 × 13 × 8 cm · detachable shoulder strap',
    origin: 'Italy · 2021',
    includes: 'Bag, dust bag, authentication card',
    image:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1100&q=85',
  },
  6: {
    description:
      'A warm pool of light and a little bit of seventies optimism. The tapered brass base and adjustable shade make this vintage lamp a natural companion for a bedside table or a quiet reading corner.',
    story:
      'Sourced from a small estate in the Netherlands. Rewired and safety checked; the gentle patina has been preserved.',
    material: 'Brushed brass, lacquered metal shade',
    dimensions: '48 cm high · shade diameter 22 cm',
    origin: 'Netherlands · circa 1970',
    includes: 'Table lamp, new fabric-covered cord',
    image:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1100&q=85',
  },
  7: {
    description:
      'A remarkable first pressing from a record that changed the sound of a generation. The sleeve has the soft, honest wear of a record that was loved, while the vinyl still plays beautifully.',
    story:
      'From the personal collection of a longtime New York record-shop owner. Visually graded VG+ and play-tested across both sides.',
    material: '12-inch vinyl, original printed sleeve',
    dimensions: '12-inch LP · mono pressing',
    origin: 'United States · 1967',
    includes: 'Original LP and printed inner sleeve',
    image:
      'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=1100&q=85',
  },
  8: {
    description:
      'An expressive, one-of-a-kind vessel with the subtle marks of the maker’s hands. Its earthy glaze and generous shape bring a quiet presence to a shelf, a table, or a favorite branch from the garden.',
    story:
      'Thrown and glazed by ceramicist June Park in her small coastal studio. No two pieces from this firing are alike.',
    material: 'Hand-thrown stoneware, ash glaze',
    dimensions: '24 cm high · approximately 16 cm wide',
    origin: 'Maine, USA · 2023',
    includes: 'Signed one-of-one ceramic vase',
    image:
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1100&q=85',
  },
}

const iconPaths = {
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></>,
  watch: <><circle cx="12" cy="12" r="7.5" /><path d="M9 2.8h6M9 21.2h6M12 8v4l2.5 1.5" /></>,
  frame: <><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><circle cx="9" cy="9" r="1.5" /><path d="m20.5 15-5-5L5 20.5" /></>,
  camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></>,
  gem: <><path d="m12 3 8.5 6-8.5 12L3.5 9 12 3Z" /><path d="m3.5 9 17 0M8.5 9l3.5 12L15.5 9 12 3" /></>,
  chair: <><path d="M7 11V5h10v6M5 11h14v5H5zM7 16v5m10-5v5" /></>,
  sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14ZM5 3l.7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3Z" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  heart: <path d="M20.8 8.8c0 4.3-8.8 10-8.8 10s-8.8-5.7-8.8-10A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z" />,
  bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
}

function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {iconPaths[name]}
    </svg>
  )
}

const localeByLanguage = Object.fromEntries(
  supportedLanguages.map(({ code, locale }) => [code, locale]),
)

function formatPrice(price, language) {
  return new Intl.NumberFormat(localeByLanguage[language] || 'vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(price) || 0)
}

function getInitialAuctionState(availableLots = lots) {
  return {
    bids: Object.fromEntries(availableLots.map((lot) => [lot.id, lot.currentBid])),
    bidCounts: Object.fromEntries(availableLots.map((lot) => [lot.id, lot.bids])),
    bidHistory: Object.fromEntries(availableLots.map((lot) => [lot.id, []])),
  }
}

function loadAuctionState(availableLots = lots) {
  const initialState = getInitialAuctionState(availableLots)

  try {
    const storedState = JSON.parse(window.localStorage.getItem(auctionStorageKey) || 'null')
    if (!storedState || typeof storedState !== 'object') return initialState

    return {
      bids: Object.fromEntries(availableLots.map((lot) => {
        const storedBid = storedState.bids?.[lot.id]
        return [lot.id, Number.isSafeInteger(storedBid) && storedBid >= lot.currentBid
          ? storedBid
          : initialState.bids[lot.id]]
      })),
      bidCounts: Object.fromEntries(availableLots.map((lot) => {
        const storedCount = storedState.bidCounts?.[lot.id]
        return [lot.id, Number.isSafeInteger(storedCount) && storedCount >= lot.bids
          ? storedCount
          : initialState.bidCounts[lot.id]]
      })),
      bidHistory: Object.fromEntries(availableLots.map((lot) => {
        const history = storedState.bidHistory?.[lot.id]
        const validHistory = Array.isArray(history)
          ? history.filter((entry) =>
            Number.isSafeInteger(entry?.amount)
            && entry.amount >= lot.currentBid + minimumBidIncrement
            && typeof entry.bidder === 'string'
            && Number.isFinite(Date.parse(entry.timestamp)),
          ).slice(-100)
          : []
        return [lot.id, validHistory]
      })),
    }
  } catch (error) {
    console.warn('Unable to load saved demo auction data.', error)
    return initialState
  }
}

function loadSavedLots(availableLots = lots) {
  try {
    const savedLots = JSON.parse(window.localStorage.getItem(favoriteStorageKey) || '[]')
    if (!Array.isArray(savedLots)) return []
    return [...new Set(savedLots.filter((id) => availableLots.some((lot) => lot.id === id)))]
  } catch (error) {
    console.warn('Unable to load saved finds.', error)
    return []
  }
}

function loadCreatedLots() {
  try {
    const storedLots = JSON.parse(window.localStorage.getItem(createdLotsStorageKey) || '[]')
    if (!Array.isArray(storedLots)) return []

    return storedLots.filter((lot) =>
      Number.isSafeInteger(lot?.id)
      && lot.id > 0
      && typeof lot.title === 'string'
      && lot.title.trim()
      && typeof lot.category === 'string'
      && typeof lot.image === 'string'
      && typeof lot.seller === 'string'
      && Number.isSafeInteger(lot.currentBid)
      && lot.currentBid > 0
      && typeof lot.endsAt === 'string'
      && Number.isFinite(Date.parse(lot.endsAt))
      && lot.detail
      && typeof lot.detail.description === 'string',
    ).map((lot) => ({
      ...lot,
      remainingSeconds: Math.max(0, Math.ceil((Date.parse(lot.endsAt) - Date.now()) / 1000)),
    }))
  } catch (error) {
    console.warn('Unable to load your demo auctions.', error)
    return []
  }
}

function formatRemaining(seconds, t, language) {
  if (seconds <= 0) return t.ended
  const numberFormat = new Intl.NumberFormat(localeByLanguage[language] || 'en-US', {
    minimumIntegerDigits: 2,
    useGrouping: false,
  })
  const hours = Math.floor(seconds / 3600)
  const formattedHours = numberFormat.format(hours)
  const minutes = Math.floor((seconds % 3600) / 60)
  const formattedMinutes = numberFormat.format(minutes)
  const formattedSeconds = numberFormat.format(seconds % 60)
  return `${formattedHours}:${formattedMinutes}:${formattedSeconds}`
}

function formatAuctionDate(date, language) {
  return new Intl.DateTimeFormat(localeByLanguage[language] || 'en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)
}

function formatBidTime(timestamp, language) {
  return new Intl.DateTimeFormat(localeByLanguage[language] || 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

function localizeLot(lot, language, t) {
  const translation = localizedLots[language]?.[lot.id]
  return {
    ...lot,
    title: translation?.title || lot.title,
    categoryLabel: t.categoryNames[lot.category] || lot.category,
    condition: translation?.condition || lot.condition,
    badgeLabel:
      lot.badge === 'FEATURED'
        ? t.featured
        : lot.badge === 'ENDING SOON'
          ? t.endingBadge
          : lot.badge,
  }
}

function localizeProductDetail(detail, lotId, language) {
  const translated = localizedProductDetails[language]?.[lotId]
  if (!translated) return detail
  const [description, story, material, dimensions, origin, includes] = translated
  return { ...detail, description, story, material, dimensions, origin, includes }
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=85'

function mapAuctionToLot(auction) {
  const product = auction.product || {}
  const image = product.images?.[0]?.imageUrl || FALLBACK_IMAGE
  const specs = product.specifications || {}
  const specEntries = Object.entries(specs)
  const detailImage = image.replace('w=900', 'w=1100')
  return {
    id: auction.id,
    title: product.name || 'Untitled',
    category: product.category?.name || 'Collectibles',
    image,
    currentBid: Number(auction.currentPrice) || 0,
    bids: auction.bidCount || 0,
    endsIn: '',
    endsAt: auction.endTime,
    startsAt: auction.startTime,
    seller: auction.seller?.fullName || product.seller?.fullName || 'Unknown',
    sellerEmail: auction.seller?.email || product.seller?.email || '',
    badge: auction.status === 'SCHEDULED' ? 'UPCOMING' : undefined,
    condition: product.condition || '',
    startingBid: Number(auction.startingPrice) || 0,
    increment: Number(auction.customIncrement) || 1,
    buyNowPrice: auction.buyNowPrice ? Number(auction.buyNowPrice) : null,
    status: auction.status,
    detail: {
      description: product.description || '',
      story: product.description || '',
      material: specEntries[0] ? `${specEntries[0][0]}: ${specEntries[0][1]}` : '',
      dimensions: specEntries[1] ? `${specEntries[1][0]}: ${specEntries[1][1]}` : '',
      origin: specEntries[2] ? `${specEntries[2][0]}: ${specEntries[2][1]}` : '',
      includes: specEntries[3] ? `${specEntries[3][0]}: ${specEntries[3][1]}` : '',
      image: detailImage,
    },
  }
}

function AuctionCard({ lot, isFavorite, onFavorite, onBid, t, language }) {
  return (
    <article className="lot-card group">
      <div className="lot-image-wrap">
        <Link aria-label={t.viewDetails(lot.title)} className="lot-image-link" to={`/product/${lot.id}`}>
        <img className="lot-image" src={lot.image} alt={lot.title} />
        {lot.badge && (
          <span className={`lot-badge ${lot.badge === 'ENDING SOON' ? 'badge-urgent' : ''}`}>
            {lot.badge === 'ENDING SOON' && <span className="live-dot" />}
            {lot.badgeLabel}
          </span>
        )}
        <span
          aria-label={lot.remainingSeconds <= 0
            ? t.ended
            : `${t.endsIn} ${lot.endsIn} ${t.secondsShort}`}
          className={`image-time ${lot.remainingSeconds < 3600 && lot.remainingSeconds > 0 ? 'countdown-urgent' : ''} ${lot.remainingSeconds <= 0 ? 'countdown-ended' : ''}`}
        >
          <Icon name="clock" size={14} />
          <span className="image-time-copy">
            <small>{lot.remainingSeconds <= 0 ? t.ended : t.endsIn}</small>
            <strong>{lot.endsIn}</strong>
          </span>
        </span>
        </Link>
        <button
          aria-label={isFavorite ? t.removeSaved(lot.title) : t.saveFind(lot.title)}
          aria-pressed={isFavorite}
          className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`}
          onClick={() => onFavorite(lot.id)}
          type="button"
        >
          <Icon name="heart" size={18} />
        </button>
      </div>
      <div className="lot-details">
        <div className="lot-category">{lot.categoryLabel}</div>
        <h3><Link to={`/product/${lot.id}`}>{lot.title}</Link></h3>
        <p className="lot-condition">{lot.condition}</p>
        <div className="lot-card-footer">
          <div>
            <span className="bid-label">{t.currentBid}</span>
            <strong className="bid-amount">{formatPrice(lot.currentBid, language)}</strong>
            <span className="bid-count">{t.bids(lot.bidCount)}</span>
          </div>
          <button
            className="bid-button"
            disabled={lot.remainingSeconds <= 0}
            onClick={() => onBid(lot.id)}
            type="button"
          >
            {t.bid} <Icon name="arrow" size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}

function ProductDetail({
  lot,
  detail,
  bid,
  bidCount,
  endsIn,
  remainingSeconds,
  bidHistory,
  isFavorite,
  onFavorite,
  onBid,
  onSignIn,
  t,
  language,
}) {
  const [selectedImage, setSelectedImage] = useState(detail.image)
  const gallery = [...new Set([detail.image, lot.image])]

  return (
    <div className="product-page">
      <div className="product-breadcrumb">
        <Link to="/">{t.productExplore}</Link>
        <Icon name="chevron" size={14} />
        <Link to="/#auctions">{lot.categoryLabel}</Link>
        <Icon name="chevron" size={14} />
        <span>{lot.title}</span>
      </div>

      <div className="product-layout">
        <section aria-label={t.productPhotos(lot.title)} className="product-gallery">
          <div className="product-main-image">
            <img src={selectedImage} alt={lot.title} />
            {lot.badge &&             <span className="product-image-badge">{lot.badgeLabel}</span>}
            <span className="product-image-number">{t.lotNumber} {String(lot.id).padStart(3, '0')}</span>
          </div>
          <div className="product-thumbnails">
            {gallery.map((image, index) => (
              <button
                aria-label={`${t.productGalleryCaption} ${index + 1}`}
                aria-pressed={selectedImage === image}
                className={`product-thumbnail ${selectedImage === image ? 'thumbnail-active' : ''}`}
                key={image}
                onClick={() => setSelectedImage(image)}
                type="button"
              >
                <img alt="" src={image} />
              </button>
            ))}
            <span className="gallery-caption">{t.productGalleryCaption}</span>
          </div>
        </section>

        <section className="product-information">
          <div className="product-category">{lot.categoryLabel} <span>·</span> {t.lotNumber} {String(lot.id).padStart(3, '0')}</div>
          <h1>{lot.title}</h1>
          <div className="product-condition">{lot.condition}</div>
          <p className="product-description">{detail.description}</p>

          <div className="product-seller">
            <div className="seller-avatar">{lot.seller.slice(0, 1)}</div>
            <div><span>{t.curatedBy}</span><strong>{lot.seller}</strong></div>
            <span className="seller-verified"><Icon name="shield" size={14} /> {t.verified}</span>
          </div>

          <div className="product-bid-panel">
            <div className="product-bid-topline">
              <span><span className="live-dot" /> {t.liveAuction}</span>
            </div>
            <div
              aria-label={`${t.auctionEndsIn} ${endsIn}`}
              className={`product-countdown-panel ${remainingSeconds < 3600 && remainingSeconds > 0 ? 'countdown-urgent' : ''} ${remainingSeconds <= 0 ? 'countdown-ended' : ''}`}
            >
              <Icon name="clock" size={21} />
              <span><small>{t.auctionEndsIn}</small><strong>{endsIn}</strong></span>
            </div>
            <div className="product-bid-price">
              <span>{t.currentBid}</span>
              <strong>{formatPrice(bid, language)}</strong>
              <small>{t.bidsSoFar(bidCount)}</small>
            </div>
            <button
              className="product-bid-button"
              disabled={remainingSeconds <= 0}
              onClick={onBid}
              type="button"
            >
              {t.placeBid} <Icon name="arrow" size={17} />
            </button>
            <div className="bid-helper">{t.nextBid}: {formatPrice(bid + (lot.increment || 25), language)} · {t.noFeesUntilWin}</div>
            <button
              aria-pressed={isFavorite}
              className={`save-product-button ${isFavorite ? 'is-favorite' : ''}`}
              onClick={onFavorite}
              type="button"
            >
              <Icon name="heart" size={17} />
              {isFavorite ? t.savedToFinds : t.saveThisFind}
            </button>
            <p className="bid-signin-prompt">
              {t.newToFound} <button onClick={onSignIn} type="button">{t.createFreeAccount}</button> {t.toBid}
            </p>
          </div>

          <section aria-labelledby="bid-history-heading" className="bid-history">
            <div className="bid-history-heading">
              <h2 id="bid-history-heading">{t.bidHistoryHeading}</h2>
              <span>{t.demoSessionLabel}</span>
            </div>
            {bidHistory.length > 0 ? (
              <ol className="bid-history-list">
                {[...bidHistory].reverse().map((entry, index) => (
                  <li key={`${entry.timestamp}-${index}`}>
                    <div>
                      <strong>{formatPrice(entry.amount, language)}</strong>
                      <span>{t.bidBy(entry.bidder)}</span>
                    </div>
                    <time dateTime={entry.timestamp}>{formatBidTime(entry.timestamp, language)}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="bid-history-empty">{t.bidHistoryEmpty}</p>
            )}
          </section>

          <AuctionDetails
            bid={bid}
            bidCount={bidCount}
            history={bidHistory}
            language={language}
            lot={lot}
            remainingSeconds={remainingSeconds}
            t={t}
          />

          <div className="product-assurances">
            <div>            <Icon name="shield" size={17} /><span><strong>{t.curatorVerified}</strong>{t.checkedBeforeListing}</span></div>
            <div>            <Icon name="bag" size={17} /><span><strong>{t.carefulDelivery}</strong>{t.insuredShipping}</span></div>
          </div>
          <section aria-labelledby="shipping-heading" className="shipping-details">
            <div className="shipping-details-heading">
              <Icon name="bag" size={18} />
              <h2 id="shipping-heading">{t.shippingDetailsHeading}</h2>
            </div>
            <p className="shipping-included">{t.shippingIncluded}</p>
            <div className="shipping-estimate">
              <span className="shipping-estimate-icon"><Icon name="clock" size={16} /></span>
              <span>{t.shippingDispatch}<br /><strong>{t.shippingEstimate}</strong></span>
            </div>
            <p className="shipping-tracking">{t.shippingTracking}</p>
          </section>
        </section>
      </div>

      <section className="product-story">
        <div className="product-story-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> {t.aboutThisFind}</div>
          <h2>{t.backstoryOne}<br />{t.backstoryTwo} <em>{t.backstoryEmphasis}</em></h2>
          <p>{detail.story}</p>
        </div>
        <div className="product-specifications">
          <h3>{t.productDetails}</h3>
          <dl>
            <div><dt>{t.material}</dt><dd>{detail.material}</dd></div>
            <div><dt>{t.dimensions}</dt><dd>{detail.dimensions}</dd></div>
            <div><dt>{t.originEra}</dt><dd>{detail.origin}</dd></div>
            <div><dt>{t.included}</dt><dd>{detail.includes}</dd></div>
            <div><dt>{t.condition}</dt><dd>{lot.condition}</dd></div>
          </dl>
          <p className="specification-note"><Icon name="shield" size={15} /> {t.checkedByCurators}</p>
        </div>
      </section>

      <section className="product-footer-cta">
        <span className="note-star">✳</span>
        <div><strong>{t.findsGoodHomes}</strong><span>{t.yoursNext}</span></div>
        <Link className="text-link" to="/">{t.exploreMoreFinds} <Icon name="arrow" size={17} /></Link>
      </section>
    </div>
  )
}

function AuctionDetails({ lot, bid, bidCount, remainingSeconds, history, t, language }) {
  const [closesAt] = useState(() => new Date(Date.now() + remainingSeconds * 1000))
  const highestBidder = history.at(-1)?.bidder || t.noBidsYet

  return (
    <section aria-labelledby="auction-details-heading" className="auction-details">
      <div className="auction-details-heading">
        <div className="eyebrow"><span className="eyebrow-line" /> {t.auctionDetailsEyebrow}</div>
        <h2 id="auction-details-heading">{t.auctionDetailsHeading}</h2>
      </div>
      <dl>
        <div><dt>{t.openingBid}</dt><dd>{formatPrice(lot.startingBid ?? lot.currentBid, language)}</dd></div>
        <div><dt>{t.currentBid}</dt><dd>{formatPrice(bid, language)}</dd></div>
        <div><dt>{t.minimumIncrement}</dt><dd>{formatPrice(lot.increment || minimumBidIncrement, language)}</dd></div>
        <div><dt>{t.totalBids}</dt><dd>{bidCount}</dd></div>
        <div><dt>{t.highestBidder}</dt><dd>{highestBidder}</dd></div>
        <div><dt>{t.auctionCloses}</dt><dd><time dateTime={closesAt.toISOString()}>{formatAuctionDate(closesAt, language)}</time></dd></div>
      </dl>
      <p>{t.demoAuctionDetailsNote}</p>
    </section>
  )
}

function PersonalProfile({
  user,
  lots: allLots,
  favorites,
  bidHistory,
  onProfileUpdate,
  onSignOut,
  t,
  language,
}) {
  const [name, setName] = useState(user.name)
  const myBids = allLots.flatMap((lot) =>
    (bidHistory[lot.id] || [])
      .filter((entry) => entry.bidderEmail
        ? entry.bidderEmail === user.email
        : entry.bidder === user.name)
      .map((entry) => ({ ...entry, lot })),
  ).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
  const favoriteLots = allLots.filter((lot) => favorites.includes(lot.id))
  const myLots = allLots.filter((lot) => lot.sellerEmail
    ? lot.sellerEmail === user.email
    : lot.seller === user.name)

  function handleSubmit(event) {
    event.preventDefault()
    const updatedName = name.trim()
    if (updatedName) onProfileUpdate(updatedName)
  }

  return (
    <section aria-labelledby="profile-title" className="profile-page">
      <div className="profile-intro">
        <div className="eyebrow"><span className="eyebrow-line" /> {t.profileEyebrow}</div>
        <h1 id="profile-title">{t.profileTitle}</h1>
        <p>{t.profileDescription}</p>
      </div>
      <div className="profile-grid">
        <section aria-labelledby="profile-details-title" className="profile-card profile-account-card">
          <div className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <h2 id="profile-details-title">{t.accountDetails}</h2>
          <form className="profile-form" onSubmit={handleSubmit}>
            <label>
              {t.yourName}
              <input onChange={(event) => setName(event.target.value)} required value={name} />
            </label>
            <label>
              {t.emailAddress}
              <input readOnly value={user.email} />
            </label>
            <button className="profile-action" type="submit">{t.saveProfile}</button>
          </form>
          <button className="profile-signout" onClick={onSignOut} type="button">{t.signOut(user.name)}</button>
        </section>
        <div className="profile-main">
          <section aria-label={t.profileSummary} className="profile-stats">
            <div><strong>{favoriteLots.length}</strong><span>{t.savedFinds}</span></div>
            <div><strong>{myBids.length}</strong><span>{t.myBids}</span></div>
            <div><strong>{myLots.length}</strong><span>{t.myAuctions}</span></div>
          </section>
          <section aria-labelledby="profile-bids-title" className="profile-card profile-list-section">
            <div className="profile-section-heading">
              <h2 id="profile-bids-title">{t.myBids}</h2>
              <span>{myBids.length}</span>
            </div>
            {myBids.length ? (
              <ul>
                {myBids.map((entry) => (
                  <li key={`${entry.lot.id}-${entry.timestamp}`}>
                    <Link to={`/product/${entry.lot.id}`}>{entry.lot.title}</Link>
                    <span>{formatPrice(entry.amount, language)} · {formatBidTime(entry.timestamp, language)}</span>
                  </li>
                ))}
              </ul>
            ) : <p>{t.profileNoBids}</p>}
          </section>
          <section aria-labelledby="profile-favorites-title" className="profile-card profile-list-section">
            <div className="profile-section-heading">
              <h2 id="profile-favorites-title">{t.savedFinds}</h2>
              <span>{favoriteLots.length}</span>
            </div>
            {favoriteLots.length ? (
              <ul>
                {favoriteLots.map((lot) => (
                  <li key={lot.id}>
                    <Link to={`/product/${lot.id}`}>{localizeLot(lot, language, t).title}</Link>
                    <span>{formatPrice(lot.currentBid, language)}</span>
                  </li>
                ))}
              </ul>
            ) : <p>{t.profileNoSavedFinds}</p>}
          </section>
          <section aria-labelledby="profile-auctions-title" className="profile-card profile-list-section">
            <div className="profile-section-heading">
              <h2 id="profile-auctions-title">{t.myAuctions}</h2>
              <Link to="/create-auction">{t.createAuction}</Link>
            </div>
            {myLots.length ? (
              <ul>
                {myLots.map((lot) => (
                  <li key={lot.id}>
                    <Link to={`/product/${lot.id}`}>{lot.title}</Link>
                    <span>{formatPrice(lot.currentBid, language)}</span>
                  </li>
                ))}
              </ul>
            ) : <p>{t.profileNoAuctions}</p>}
          </section>
        </div>
      </div>
      <p className="profile-demo-note">{t.profileDemoNote}</p>
    </section>
  )
}

function CreateAuction({ onCreate, t, categories: catOptions = categories }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(catOptions.find((item) => item.name !== 'All lots')?.name || '')
  const [condition, setCondition] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState('')
  const [startingBid, setStartingBid] = useState('')
  const [durationHours, setDurationHours] = useState('72')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const bid = Number(startingBid)
    if (!Number.isSafeInteger(bid) || bid < 1) {
      setError(t.startingBidError)
      return
    }

    onCreate({
      title: title.trim(),
      category,
      condition: condition.trim(),
      description: description.trim(),
      image: image.trim(),
      startingBid: bid,
      durationHours: Number(durationHours),
    })
  }

  return (
    <section aria-labelledby="create-auction-title" className="create-auction-page">
      <div className="profile-intro">
        <div className="eyebrow"><span className="eyebrow-line" /> {t.sellerStudio}</div>
        <h1 id="create-auction-title">{t.createAuctionTitle}</h1>
        <p>{t.createAuctionDescription}</p>
      </div>
      <form className="create-auction-form" onSubmit={handleSubmit}>
        <label>
          {t.auctionItemTitle}
          <input maxLength={90} onChange={(event) => setTitle(event.target.value)} required value={title} />
        </label>
        <div className="create-auction-fields">
          <label>
            {t.categoryLabel}
            <select onChange={(event) => setCategory(event.target.value)} value={category}>
              {catOptions.filter((item) => item.name !== 'All lots').map((item) => (
                <option key={item.name} value={item.name}>{t.categoryNames[item.name] || item.name}</option>
              ))}
            </select>
          </label>
          <label>
            {t.condition}
            <input maxLength={80} onChange={(event) => setCondition(event.target.value)} required value={condition} />
          </label>
        </div>
        <label>
          {t.auctionDescriptionLabel}
          <textarea maxLength={1200} onChange={(event) => setDescription(event.target.value)} required rows={5} value={description} />
        </label>
        <label>
          {t.imageUrlLabel}
          <input onChange={(event) => setImage(event.target.value)} placeholder="https://…" type="url" value={image} />
        </label>
        <div className="create-auction-fields">
          <label>
            {t.openingBid}
            <input min="1" onChange={(event) => { setStartingBid(event.target.value); setError('') }} required step="1" type="number" value={startingBid} />
          </label>
          <label>
            {t.auctionDuration}
            <select onChange={(event) => setDurationHours(event.target.value)} value={durationHours}>
              <option value="24">{t.durationOneDay}</option>
              <option value="72">{t.durationThreeDays}</option>
              <option value="168">{t.durationOneWeek}</option>
            </select>
          </label>
        </div>
        {error && <p className="bid-form-error" role="alert">{error}</p>}
        <button className="profile-action create-auction-submit" type="submit">{t.publishAuction}</button>
        <p className="profile-demo-note">{t.createAuctionDemoNote}</p>
      </form>
    </section>
  )
}

function BidModal({ lot, currentBid, onClose, onSubmit, t, language }) {
  const minimumBid = currentBid + (lot.increment || minimumBidIncrement)
  const [amount, setAmount] = useState(String(minimumBid))
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const numericAmount = Number(amount)
    if (!Number.isSafeInteger(numericAmount) || numericAmount < minimumBid) {
      setError(t.bidMustBeAtLeast(formatPrice(minimumBid, language)))
      return
    }

    onSubmit(numericAmount)
  }

  return (
    <div
      className="auth-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section aria-describedby="bid-modal-description" aria-labelledby="bid-modal-title" aria-modal="true" className="bid-dialog" role="dialog">
        <button aria-label={t.closeDialog} className="auth-close" onClick={onClose} type="button">
          <Icon name="close" size={19} />
        </button>
        <div className="auth-eyebrow">{t.liveAuction}</div>
        <h2 id="bid-modal-title">{t.bidModalTitle}</h2>
        <p id="bid-modal-description" className="bid-modal-product">{lot.title}</p>
        <div className="bid-modal-current">
          <span>{t.currentBid}</span>
          <strong>{formatPrice(currentBid, language)}</strong>
        </div>
        <form className="bid-form" onSubmit={handleSubmit}>
          <label htmlFor="bid-amount">{t.bidAmountLabel}</label>
          <div className="bid-input-wrap">
            <span aria-hidden="true">$</span>
            <input
              autoFocus
              id="bid-amount"
              onChange={(event) => {
                setAmount(event.target.value)
                setError('')
              }}
              required
              step="1"
              type="number"
              value={amount}
            />
          </div>
          <p className="bid-minimum">{t.minimumBid(formatPrice(minimumBid, language))}</p>
          {error && <p className="bid-form-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit">
            {t.confirmBid} <Icon name="arrow" size={16} />
          </button>
          <button className="bid-cancel" onClick={onClose} type="button">{t.cancel}</button>
        </form>
      </section>
    </div>
  )
}

function AuthenticationModal({ mode, onClose, onModeChange, onSuccess, t }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const isSignUp = mode === 'signup'

  function handleSubmit(event) {
    event.preventDefault()
    onSuccess({ name: name.trim(), email: email.trim(), password, isSignUp })
  }

  return (
    <div
      className="auth-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section aria-labelledby="auth-title" aria-modal="true" className="auth-dialog" role="dialog">
        <button aria-label={t.closeDialog} className="auth-close" onClick={onClose} type="button">
          <Icon name="close" size={19} />
        </button>
        <Link aria-label={t.home} className="wordmark auth-wordmark" onClick={onClose} to="/">
          found<span className="wordmark-period">.</span>
        </Link>
        <div className="auth-eyebrow">{t.tagline}</div>
        <h2 id="auth-title">        {isSignUp ? t.signUpPageTitle : t.signInPageTitle}</h2>
        <p className="auth-description">
          {isSignUp ? t.signUpDescription : t.signInDescription}
        </p>
        <div aria-label={t.chooseAuth} className="auth-tabs" role="tablist">
          <button
            aria-selected={!isSignUp}
            className={`auth-tab ${!isSignUp ? 'auth-tab-active' : ''}`}
            onClick={() => onModeChange('login')}
            role="tab"
            type="button"
          >{t.signIn}</button>
          <button
            aria-selected={isSignUp}
            className={`auth-tab ${isSignUp ? 'auth-tab-active' : ''}`}
            onClick={() => onModeChange('signup')}
            role="tab"
            type="button"
          >{t.createAccount}</button>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <label>
              {t.yourName}
              <input
                autoComplete="name"
                onChange={(event) => setName(event.target.value)}
                placeholder={t.namePlaceholder}
                required
                value={name}
              />
            </label>
          )}
          <label>
            {t.emailAddress}
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t.emailPlaceholder}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            {t.password}
            <input
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t.passwordPlaceholder}
              required
              type="password"
              value={password}
            />
          </label>
          <button className="auth-submit" type="submit">
            {isSignUp ? t.createMyAccount : t.signIn} <Icon name="arrow" size={16} />
          </button>
        </form>
        <p className="auth-legal">
          {t.termsIntro} <a href="#terms" onClick={(event) => event.preventDefault()}>{t.terms}</a> {t.and} <a href="#privacy" onClick={(event) => event.preventDefault()}>{t.privacy}</a>.
        </p>
        <div className="auth-demo-note">{t.demoAuthNote}</div>
      </section>
    </div>
  )
}

const walletTypeLabel = {
  DEPOSIT: 'Nạp tiền',
  HOLD: 'Khóa cọc',
  RELEASE: 'Nhả cọc',
  SETTLED: 'Chốt thanh toán',
  CHARGE: 'Trừ tiền',
  SALE_CREDIT: 'Tiền bán hàng',
}

function WalletSection({ user, language }) {
  const [amount, setAmount] = useState('')
  const [transactions, setTransactions] = useState([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    api.get('/wallet/transactions?limit=50').then((d) => setTransactions(d.items || [])).catch(() => {})
  }, [])

  async function deposit(e) {
    e.preventDefault()
    setNotice('')
    try {
      const w = await api.post('/wallet/deposit', { amount: Number(amount) })
      setNotice(`Nạp thành công. Số dư mới: ${formatPrice(w.balance, language)}`)
      setAmount('')
    } catch (error) {
      setNotice(error.message)
    }
  }

  return (
    <section className="profile-page">
      <div className="profile-intro">
        <div className="eyebrow"><span className="eyebrow-line" /> VÍ NỘI BỘ</div>
        <h1>Ví của bạn</h1>
        <p>Nạp tiền mô phỏng để tham gia đấu giá.</p>
      </div>
      <div className="profile-card" style={{ padding: 24 }}>
        <div style={{ fontSize: 32, fontWeight: 700, color: '#183a32' }}>{formatPrice(user?.balance, language)}</div>
        <form onSubmit={deposit} style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <input
            type="number"
            min={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Số tiền nạp (VNĐ)"
            style={{ flex: 1, padding: '10px 12px', border: '1px solid #e1dfd6', borderRadius: 0 }}
          />
          <button type="submit" className="profile-action">Nạp tiền</button>
        </form>
        {notice && <p style={{ marginTop: 12, color: '#9b5b46' }}>{notice}</p>}
      </div>
      <h2 style={{ marginTop: 24, color: '#294638' }}>Lịch sử giao dịch</h2>
      <div className="profile-card" style={{ padding: '8px 16px' }}>
        {transactions.length === 0 ? (
          <p style={{ color: '#85857a' }}>Chưa có giao dịch nào.</p>
        ) : transactions.map((tx) => (
          <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid #eeece4' }}>
            <span style={{ color: '#355342' }}>{walletTypeLabel[tx.type] || tx.type}</span>
            <span style={{ color: Number(tx.amount) >= 0 ? '#3a7d5c' : '#b9563c', fontWeight: 600 }}>{formatPrice(tx.amount, language)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function AdminSection({ language }) {
  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState([])
  const [users, setUsers] = useState([])
  const [notice, setNotice] = useState('')

  async function load() {
    try {
      const [s, p, u] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/auctions/pending?limit=50'),
        api.get('/admin/users?limit=50'),
      ])
      setStats(s)
      setPending(p.items || [])
      setUsers(u.items || [])
    } catch (e) {
      setNotice(e.message)
    }
  }
  useEffect(() => { load() }, [])

  async function review(id, status) {
    try {
      await api.patch(`/admin/auctions/${id}/moderation`, { status })
      setNotice(status === 'APPROVED' ? 'Đã duyệt phiên.' : 'Đã từ chối phiên.')
      load()
    } catch (e) { setNotice(e.message) }
  }
  async function toggleUser(id, status) {
    try {
      await api.patch(`/admin/users/${id}/status`, { status })
      setNotice('Đã cập nhật trạng thái.')
      load()
    } catch (e) { setNotice(e.message) }
  }

  return (
    <section className="profile-page">
      <div className="profile-intro">
        <div className="eyebrow"><span className="eyebrow-line" /> QUẢN TRỊ HỆ THỐNG</div>
        <h1>Bảng điều khiển</h1>
      </div>
      {notice && <p style={{ color: '#9b5b46' }}>{notice}</p>}
      {stats && (
        <div className="profile-stats" style={{ marginBottom: 20 }}>
          <div><strong>{stats.totalUsers}</strong><span>Người dùng</span></div>
          <div><strong>{stats.totalAuctions}</strong><span>Phiên</span></div>
          <div><strong>{stats.activeAuctions}</strong><span>Đang hoạt động</span></div>
          <div><strong>{stats.totalOrders}</strong><span>Đơn hàng</span></div>
          <div><strong>{formatPrice(stats.totalRevenue, language)}</strong><span>Doanh thu</span></div>
        </div>
      )}
      <h2 style={{ color: '#294638', marginTop: 24 }}>Phiên đấu giá chờ duyệt</h2>
      {pending.length === 0 ? (
        <p style={{ color: '#85857a' }}>Không có phiên nào chờ duyệt.</p>
      ) : pending.map((a) => (
        <div key={a.id} className="profile-card" style={{ padding: 16, marginTop: 8 }}>
          <div style={{ fontWeight: 600, color: '#294638' }}>{a.product?.name}</div>
          <div style={{ fontSize: 12, color: '#85857a' }}>{formatPrice(a.startingPrice, language)}</div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button className="profile-action" onClick={() => review(a.id, 'APPROVED')}>Duyệt</button>
            <button className="profile-signout" style={{ width: 'auto', padding: '9px 14px' }} onClick={() => review(a.id, 'REJECTED')}>Từ chối</button>
          </div>
        </div>
      ))}
      <h2 style={{ color: '#294638', marginTop: 24 }}>Người dùng</h2>
      {users.map((u) => (
        <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid #eeece4' }}>
          <span style={{ color: '#355342' }}>{u.fullName} <span style={{ color: '#999', fontSize: 12 }}>({u.email})</span></span>
          <button className="profile-signout" style={{ width: 'auto', padding: '6px 12px' }} onClick={() => toggleUser(u.id, u.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE')}>
            {u.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
          </button>
        </div>
      ))}
    </section>
  )
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user: authUser, login: authLogin, register: authRegister, logout: authLogout, refreshUser } = useAuth()
  const signedInUser = authUser?.fullName || ''
  const signedInEmail = authUser?.email || ''
  const [serverLots, setServerLots] = useState([])
  const [dynamicCategories, setDynamicCategories] = useState(categories)
  const [customLots, setCustomLots] = useState(loadCreatedLots)
  const allLots = useMemo(() => [...serverLots, ...customLots], [serverLots, customLots])
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem('found-language')
    return translations[savedLanguage] ? savedLanguage : 'en'
  })
  const t = translations[language]
  const isProfile = location.pathname === '/profile'
  const isCreateAuction = location.pathname === '/create-auction'
  const isWallet = location.pathname === '/wallet'
  const isAdmin = location.pathname === '/admin'
  const authMode = location.pathname === '/signup'
    ? 'signup'
    : location.pathname === '/login'
      ? 'login'
      : null
  const contentPath = authMode ? location.state?.from || '/' : location.pathname
  const productMatch = contentPath.match(/^\/product\/([0-9a-fA-F-]+)\/?$/)
  const currentProduct = productMatch ? allLots.find((lot) => lot.id === productMatch[1]) : null
  const displayedProduct = currentProduct ? localizeLot(currentProduct, language, t) : null
  const displayedProductTitle = displayedProduct?.title
  const isNotFound = !authMode && !isProfile && !isCreateAuction && !isWallet && !isAdmin && location.pathname !== '/' && !currentProduct
  const [activeCategory, setActiveCategory] = useState('All lots')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('ending')
  const [favorites, setFavorites] = useState(() => loadSavedLots(allLots))
  const [savedOnly, setSavedOnly] = useState(false)
  const [auctionState, setAuctionState] = useState(() => loadAuctionState(allLots))
  const { bids, bidCounts, bidHistory } = auctionState
  const [remainingTimes, setRemainingTimes] = useState(() =>
    Object.fromEntries(
      allLots.map((lot) => {
        const remainingSeconds = lot.endsAt
          ? Math.max(0, Math.ceil((Date.parse(lot.endsAt) - Date.now()) / 1000))
          : (() => {
              const [hours, minutes] = lot.endsIn.split(' ').map((part) => Number.parseInt(part, 10))
              return hours * 3600 + minutes * 60
            })()
        return [lot.id, remainingSeconds]
      }),
    ),
  )
  const [toast, setToast] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [bidLotId, setBidLotId] = useState(null)
  const bidLot = allLots.find((lot) => lot.id === bidLotId)

  useEffect(() => {
    document.documentElement.lang = language
    window.localStorage.setItem('found-language', language)
  }, [language])

  useEffect(() => {
    try {
      window.localStorage.setItem(favoriteStorageKey, JSON.stringify(favorites))
    } catch (error) {
      console.error('Unable to save favorite finds.', error)
    }
  }, [favorites])

  useEffect(() => {
    try {
      window.localStorage.setItem(auctionStorageKey, JSON.stringify(auctionState))
    } catch (error) {
      console.error('Unable to save demo auction data.', error)
    }
  }, [auctionState])

  useEffect(() => {
    try {
      window.localStorage.setItem(createdLotsStorageKey, JSON.stringify(customLots))
    } catch (error) {
      console.error('Unable to save your demo auctions.', error)
    }
  }, [customLots])

  useEffect(() => {
    let cancelled = false
    async function loadMarketplace() {
      try {
        const [cats, auctions] = await Promise.all([
          api.get('/categories?limit=100'),
          api.get('/auctions?limit=100&sortBy=endTime&order=asc'),
        ])
        if (cancelled) return
        const catItems = cats?.items || []
        if (catItems.length) {
          setDynamicCategories([
            { name: 'All lots', icon: 'grid', count: '0', id: '' },
            ...catItems.map((c) => ({ name: c.name, icon: 'grid', count: '0', id: c.id })),
          ])
        }
        const lots = (auctions?.items || []).map(mapAuctionToLot)
        setServerLots(lots)
        setRemainingTimes((current) => ({
          ...current,
          ...Object.fromEntries(
            lots.map((lot) => [lot.id, Math.max(0, Math.ceil((Date.parse(lot.endsAt) - Date.now()) / 1000))]),
          ),
        }))
        setAuctionState((current) => ({
          bids: { ...current.bids, ...Object.fromEntries(lots.map((lot) => [lot.id, lot.currentBid])) },
          bidCounts: { ...current.bidCounts, ...Object.fromEntries(lots.map((lot) => [lot.id, lot.bids])) },
          bidHistory: { ...current.bidHistory, ...Object.fromEntries(lots.map((lot) => [lot.id, []])) },
        }))
      } catch (error) {
        console.warn('Không thể tải dữ liệu từ server:', error)
      }
    }
    loadMarketplace()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!authUser) return undefined
    const socket = getSocket()
    const onBidPlaced = (payload) => {
      const lotId = payload?.auctionId
      if (!lotId) return
      setAuctionState((current) => ({
        bids: { ...current.bids, [lotId]: Number(payload.currentPrice) },
        bidCounts: { ...current.bidCounts, [lotId]: payload.bidCount },
        bidHistory: {
          ...current.bidHistory,
          [lotId]: [
            {
              amount: Number(payload.bid?.amount),
              bidder: payload.bid?.bidder?.fullName,
              timestamp: payload.bid?.createdAt,
            },
            ...(current.bidHistory[lotId] || []),
          ].slice(-100),
        },
      }))
      setRemainingTimes((current) => ({
        ...current,
        [lotId]: payload.endTime
          ? Math.max(0, Math.ceil((new Date(payload.endTime) - Date.now()) / 1000))
          : current[lotId],
      }))
    }
    socket.on('bid:placed', onBidPlaced)
    return () => socket.off('bid:placed', onBidPlaced)
  }, [authUser])

  useEffect(() => {
    if (!currentProduct || !authUser) return undefined
    const socket = getSocket()
    socket.emit('auction:join', currentProduct.id)
    return () => socket.emit('auction:leave', currentProduct.id)
  }, [currentProduct?.id, authUser])

  useEffect(() => {
    if (!currentProduct) return undefined
    let cancelled = false
    api.get(`/bids/auctions/${currentProduct.id}?limit=50`).then((data) => {
      if (cancelled) return
      const items = (data?.items || []).map((b) => ({
        amount: Number(b.amount),
        bidder: b.bidder?.fullName,
        timestamp: b.createdAt,
      }))
      setAuctionState((current) => ({
        ...current,
        bidHistory: { ...current.bidHistory, [currentProduct.id]: items },
      }))
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [currentProduct?.id])

  useEffect(() => {
    if ((isProfile || isCreateAuction || isWallet) && !signedInUser) {
      navigate('/login', { state: { from: location.pathname }, replace: true })
    }
  }, [isCreateAuction, isProfile, isWallet, location.pathname, navigate, signedInUser])

  useEffect(() => {
    document.title = displayedProductTitle
      ? `${displayedProductTitle} · Found`
      : isProfile
        ? `${t.profileTitle} · Found`
        : isCreateAuction
          ? `${t.createAuctionTitle} · Found`
      : authMode === 'signup'
        ? `${t.createAccount} · Found`
        : authMode === 'login'
          ? `${t.signIn} · Found`
          : isNotFound
            ? t.notFoundTitle
            : t.homeTitle
  }, [authMode, displayedProductTitle, isCreateAuction, isNotFound, isProfile, t])

  useEffect(() => {
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content', t.metaDescription)
  }, [t])

  useEffect(() => {
    const interval = window.setInterval(() => {
      setRemainingTimes((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, seconds]) => [id, Math.max(0, seconds - 1)]),
        ),
      )
    }, 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const visibleLots = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = allLots.filter((lot) => {
      const matchesCategory =
        activeCategory === 'All lots' || lot.category === activeCategory
      const localizedLot = localizeLot(lot, language, t)
      const searchableText = `${lot.title} ${lot.category} ${lot.seller} ${lot.condition} ${localizedLot.title} ${localizedLot.categoryLabel} ${localizedLot.condition}`
        .toLowerCase()
        .replace(/\bwatches\b/g, 'watch')
      const matchesSearch =
        !query ||
        query.split(/\s+/).every((term) => searchableText.includes(term))
      const matchesSaved = !savedOnly || favorites.includes(lot.id)
      return matchesCategory && matchesSearch && matchesSaved
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'bids') return bidCounts[b.id] - bidCounts[a.id]
      return remainingTimes[a.id] - remainingTimes[b.id]
    })
  }, [activeCategory, allLots, bidCounts, favorites, language, remainingTimes, savedOnly, search, sortBy, t])

  function toggleFavorite(id) {
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function openBid(id) {
    const lot = allLots.find((item) => item.id === id)
    if (!lot) return
    if (!signedInUser) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (remainingTimes[id] <= 0) {
      setToast(t.ended)
      return
    }
    setBidLotId(id)
  }

  async function placeBid(id, amount) {
    const lot = allLots.find((item) => item.id === id)
    if (!lot || !signedInUser || remainingTimes[id] <= 0) return
    const minimumBid = bids[id] + (lot.increment || minimumBidIncrement)
    if (!Number.isSafeInteger(amount) || amount < minimumBid) {
      setToast(t.bidMustBeAtLeast(formatPrice(minimumBid, language)))
      return
    }

    try {
      const result = await api.post(`/bids/auctions/${id}`, { amount })
      setAuctionState((current) => ({
        bids: { ...current.bids, [id]: Number(result.currentPrice) },
        bidCounts: { ...current.bidCounts, [id]: result.bidCount },
        bidHistory: {
          ...current.bidHistory,
          [id]: [
            {
              amount: Number(result.bid.amount),
              bidder: result.bid.bidder?.fullName,
              timestamp: result.bid.createdAt,
            },
            ...(current.bidHistory[id] || []),
          ].slice(-100),
        },
      }))
      setRemainingTimes((current) => ({
        ...current,
        [id]: Math.max(0, Math.ceil((new Date(result.endTime) - Date.now()) / 1000)),
      }))
      setBidLotId(null)
      setToast(t.bidToast(localizeLot(lot, language, t).title))
    } catch (error) {
      setToast(error.message)
    }
  }

  function openAuth(mode) {
    navigate(`/${mode}`, { state: { from: location.pathname } })
  }

  async function createAuction(values) {
    const now = new Date()
    const durationSeconds = values.durationHours * 3600
    try {
      const category = dynamicCategories.find((c) => c.name === values.category)
      const product = await api.post('/products', {
        name: values.title,
        categoryId: category?.id || null,
        condition: values.condition || 'Mới',
        description: values.description || null,
        imageUrls: values.image ? [values.image] : [],
        specifications: null,
      })
      const startTime = new Date(now.getTime() + 60_000)
      const auction = await api.post('/auctions', {
        productId: product.id,
        startingPrice: values.startingBid,
        customIncrement: Math.max(1, Math.round(values.startingBid * 0.05)),
        buyNowPrice: null,
        softCloseSeconds: 30,
        startTime: startTime.toISOString(),
        endTime: new Date(startTime.getTime() + durationSeconds * 1000).toISOString(),
      })
      const newLot = mapAuctionToLot({ ...auction, product })
      setCustomLots((current) => [...current, newLot])
      setRemainingTimes((current) => ({ ...current, [newLot.id]: durationSeconds }))
      setAuctionState((current) => ({
        bids: { ...current.bids, [newLot.id]: values.startingBid },
        bidCounts: { ...current.bidCounts, [newLot.id]: 0 },
        bidHistory: { ...current.bidHistory, [newLot.id]: [] },
      }))
      setToast(t.auctionCreatedToast)
      navigate(`/product/${newLot.id}`)
    } catch (error) {
      setToast(error.message)
    }
  }

  async function completeAuthentication({ name, email, password, isSignUp }) {
    try {
      if (isSignUp) await authRegister(name, email, password)
      else await authLogin(email, password)
      navigate(location.state?.from || '/', { replace: true })
      setToast(t.welcomeToast(name || email.split('@')[0]))
    } catch (error) {
      setToast(error.message)
    }
  }

  function closeAuthentication() {
    navigate(location.state?.from || '/', { replace: true })
  }

  function selectCategory(category) {
    setActiveCategory(category)
    setSavedOnly(false)
    setMobileMenuOpen(false)
  }

  return (
    <div className="site-shell min-h-screen">
      <div className="announcement-bar">
        <span>{t.announcement}</span>
        <span className="announcement-divider">·</span>
        <span>{t.shippingNotice}</span>
        <Icon name="arrow" size={14} />
      </div>

      <header className="site-header">
        <Link aria-label={t.home} className="wordmark" to="/">
          found<span className="wordmark-period">.</span>
          <span className="wordmark-caption">{t.tagline}</span>
        </Link>
        <nav aria-label={t.mainNavigation} className={`main-nav ${mobileMenuOpen ? 'nav-open' : ''}`}>
          <Link className="nav-link nav-link-active" to="/#auctions">{t.explore}</Link>
          <Link className="nav-link" to="/#how-it-works">{t.howItWorks}</Link>
          <Link className="nav-link" to="/#community">{t.community}</Link>
          <Link
            className="nav-link mobile-create-link"
            state={{ from: '/create-auction' }}
            to={signedInUser ? '/create-auction' : '/login'}
          >
            {t.createAuction}
          </Link>
          {signedInUser && (
            <Link className="nav-link" to="/wallet">Ví</Link>
          )}
          {authUser?.role === 'ADMIN' && (
            <Link className="nav-link" to="/admin">Quản trị</Link>
          )}
        </nav>
        <div className="header-actions">
          <label className="language-control">
            <span className="sr-only">{t.language}</span>
            <select
              aria-label={t.language}
              onChange={(event) => setLanguage(event.target.value)}
              value={language}
            >
              {supportedLanguages.map((item) => (
                <option key={item.code} value={item.code}>{item.nativeLabel}</option>
              ))}
            </select>
          </label>
          <button
            aria-label={savedOnly ? t.showAllLots : t.showSavedLots}
            aria-pressed={savedOnly}
            className={`header-icon-button ${savedOnly ? 'header-icon-active' : ''}`}
            onClick={() => {
              setSavedOnly((current) => !current)
              setActiveCategory('All lots')
              if (currentProduct) navigate('/#auctions')
            }}
            type="button"
          >
            <Icon name="heart" />
            {favorites.length > 0 && <span className="icon-count">{favorites.length}</span>}
          </button>
          <Link
            className="header-create-link"
            state={{ from: '/create-auction' }}
            to={signedInUser ? '/create-auction' : '/login'}
          >
            {t.createAuction}
          </Link>
          <button
            aria-label={signedInUser ? t.openProfile(signedInUser) : t.openAccount}
            className={signedInUser ? 'avatar-button' : 'header-signin-button'}
            onClick={() => {
              if (signedInUser) {
                navigate('/profile')
              } else {
                openAuth('login')
              }
            }}
            type="button"
          >
            {signedInUser ? signedInUser.slice(0, 2).toUpperCase() : t.signIn}
          </button>
          <button
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.closeMenu : t.openMenu}
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen((current) => !current)}
            type="button"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </header>

      <main className="w-full">
        {isProfile ? (
          signedInUser && (
            <PersonalProfile
              bidHistory={bidHistory}
              favorites={favorites}
              language={language}
              lots={allLots.map((lot) => ({
                ...lot,
                currentBid: bids[lot.id] ?? lot.currentBid,
              }))}
              onProfileUpdate={async (name) => {
                try {
                  await api.patch('/auth/me', { fullName: name })
                  await refreshUser()
                  setToast(t.profileUpdatedToast)
                } catch (error) {
                  setToast(error.message)
                }
              }}
              onSignOut={async () => {
                await authLogout()
                navigate('/', { replace: true })
                setToast(t.signedOutToast)
              }}
              t={t}
              user={{ name: signedInUser, email: signedInEmail }}
            />
          )
        ) : isCreateAuction ? (
          signedInUser && <CreateAuction onCreate={createAuction} categories={dynamicCategories} t={t} />
        ) : isWallet ? (
          signedInUser && <WalletSection user={authUser} language={language} />
        ) : isAdmin ? (
          authUser?.role === 'ADMIN' ? <AdminSection language={language} /> : null
        ) : currentProduct ? (
          <ProductDetail
            bid={bids[currentProduct.id]}
            bidCount={bidCounts[currentProduct.id]}
            bidHistory={bidHistory[currentProduct.id]}
            detail={localizeProductDetail(
              currentProduct.detail || productDetails[currentProduct.id],
              currentProduct.id,
              language,
            )}
            endsIn={formatRemaining(remainingTimes[currentProduct.id], t, language)}
            isFavorite={favorites.includes(currentProduct.id)}
            language={language}
            key={currentProduct.id}
            lot={displayedProduct}
            remainingSeconds={remainingTimes[currentProduct.id]}
            onBid={() => openBid(currentProduct.id)}
            onFavorite={() => toggleFavorite(currentProduct.id)}
            onSignIn={() => openAuth('signup')}
            t={t}
          />
        ) : isNotFound ? (
          <section className="product-not-found">
            <div className="eyebrow"><span className="eyebrow-line" /> {t.notFoundEyebrow}</div>
            <h1>{t.productNotFound}</h1>
            <p>{t.productNotFoundBody}</p>
            <Link className="hero-cta" to="/">{t.exploreAuctions} <Icon name="arrow" size={17} /></Link>
          </section>
        ) : (
          <>
        <section aria-labelledby="hero-title" className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> {t.eyebrowHero}</div>
            <h1 id="hero-title">{t.heroLineOne}<br />{t.heroLineTwo} <em>{t.heroEmphasis}</em></h1>
            <p className="hero-description">
              {t.heroDescription}
            </p>
            <a className="hero-cta" href="#auctions">
              {t.heroCta} <Icon name="arrow" size={17} />
            </a>
            <div className="hero-proof">
              <div aria-hidden="true" className="avatar-stack">
                <span>m</span><span>a</span><span>j</span><span>+</span>
              </div>
              <span><strong>12,000+</strong> {t.communityCount}</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-image-frame">
              <img
                alt={t.heroImageAlt}
                className="hero-image"
                src="https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=90"
              />
            </div>
            <div className="hero-note">
              <span className="note-star">✳</span>
              <span>{t.heroNote}<br /><strong>{t.heroNoteStrong}</strong></span>
            </div>
            <div className="hero-lot-tag">
              <span className="hero-lot-dot" />
              <span><strong>{t.heroLot} 024</strong><small>Omega Seamaster · 1969</small></span>
              <span className="hero-lot-price">{formatPrice(1240, language)}</span>
            </div>
          </div>
          <div aria-hidden="true" className="hero-side-label">{t.heroSideLabel}</div>
        </section>

        <section aria-label={t.marketplaceHighlights} className="trust-strip" id="how-it-works">
          <div><Icon name="shield" size={19} /><span><strong>{t.verifiedHighlight}</strong> {t.byOurCurators}</span></div>
          <span aria-hidden="true" className="trust-divider" />
          <div><Icon name="heart" size={19} /><span><strong>{t.goodFindsPeople}</strong> {t.always}</span></div>
          <span aria-hidden="true" className="trust-divider" />
          <div><Icon name="bag" size={19} /><span><strong>{t.thoughtfulShipping}</strong> {t.onEveryLot}</span></div>
        </section>

        <section aria-labelledby="auctions-title" className="marketplace-section" id="auctions">
          <div className="market-heading-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {t.currentEdit}</div>
              <h2 id="auctions-title">{t.marketTitle}<span className="title-period">.</span></h2>
              <p className="section-subtitle">{t.marketSubtitle}</p>
            </div>
            <a className="text-link" href="#auctions" onClick={(event) => {
              event.preventDefault()
              selectCategory('All lots')
              setSearch('')
              setSavedOnly(false)
            }}>
              {t.seeAllLots} <Icon name="arrow" size={17} />
            </a>
          </div>

          <div className="market-layout">
            <aside aria-label={t.browseCategories} className="category-sidebar">
              <div className="sidebar-label">{t.browseBy}</div>
              <nav className="category-list">
                {dynamicCategories.map((category) => (
                  <button
                    aria-current={activeCategory === category.name && !savedOnly ? 'page' : undefined}
                    className={`category-button ${activeCategory === category.name && !savedOnly ? 'category-active' : ''}`}
                    key={category.name}
                    onClick={() => selectCategory(category.name)}
                    type="button"
                  >
                    <span className="category-name">
                      <Icon name={category.icon} size={18} />
                      {t.categoryNames[category.name] || category.name}
                    </span>
                    <span className="category-count">{category.count}</span>
                  </button>
                ))}
              </nav>
              <div className="sidebar-note">
                <span className="note-star">✳</span>
                <p>{t.sidebarNote}<br /><strong>{t.sidebarNoteStrong}</strong></p>
              </div>
            </aside>

            <div className="lot-content">
              <div className="market-toolbar">
                <label className="search-field">
                  <Icon name="search" size={18} />
                  <input
                    aria-label={t.searchLabel}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t.searchPlaceholder}
                    type="search"
                    value={search}
                  />
                  <kbd>⌘ K</kbd>
                </label>
                <div aria-label={t.sortLabel} className="sort-controls">
                  <span className="sort-label">{t.sort}</span>
                  <button
                    aria-pressed={sortBy === 'ending'}
                    className={sortBy === 'ending' ? 'sort-active' : ''}
                    onClick={() => setSortBy('ending')}
                    type="button"
                  >{t.endingSoon}</button>
                  <button
                    aria-pressed={sortBy === 'bids'}
                    className={sortBy === 'bids' ? 'sort-active' : ''}
                    onClick={() => setSortBy('bids')}
                    type="button"
                  >{t.mostBids}</button>
                </div>
              </div>

              {savedOnly && (
                <div className="filter-notice">
                  <Icon name="heart" size={16} />
                  {t.savedNotice}
                  <button onClick={() => setSavedOnly(false)} type="button">{t.clearFilter}</button>
                </div>
              )}

              {visibleLots.length > 0 ? (
                <div className="lots-grid">
                  {visibleLots.map((lot) => (
                    <AuctionCard
                      isFavorite={favorites.includes(lot.id)}
                      key={lot.id}
                      language={language}
                      lot={{
                        ...localizeLot(lot, language, t),
                        bidCount: bidCounts[lot.id],
                        currentBid: bids[lot.id],
                        endsIn: formatRemaining(remainingTimes[lot.id], t, language),
                        remainingSeconds: remainingTimes[lot.id],
                      }}
                      onBid={openBid}
                      onFavorite={toggleFavorite}
                      t={t}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon"><Icon name={savedOnly ? 'heart' : 'search'} size={25} /></span>
                  <h3>{savedOnly ? t.waitingFind : t.noFinds}</h3>
                  <p>{savedOnly ? t.savedEmpty : t.searchEmpty}</p>
                  <button
                    className="empty-reset"
                    onClick={() => {
                      setSearch('')
                      setSavedOnly(false)
                      selectCategory('All lots')
                    }}
                    type="button"
                  >{t.showAllFinds} <Icon name="arrow" size={15} /></button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="closing-banner" id="community">
          <div className="closing-mark">✳</div>
          <div>
            <div className="eyebrow">{t.goodThingsComeAround}</div>
            <h2>{t.closingTitle}</h2>
          </div>
          <a className="closing-cta" href="#auctions">{t.exploreAuctions} <Icon name="arrow" size={17} /></a>
        </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <Link className="wordmark footer-wordmark" to="/">found<span className="wordmark-period">.</span></Link>
        <span>{t.footerTagline}</span>
        <span>{t.footerCopyright}</span>
      </footer>

      {authMode && (
        <AuthenticationModal
          mode={authMode}
          onClose={closeAuthentication}
          onModeChange={(mode) =>
            navigate(`/${mode}`, { state: { from: location.state?.from || '/' } })
          }
          onSuccess={completeAuthentication}
          t={t}
        />
      )}

      {bidLot && (
        <BidModal
          key={bidLot.id}
          currentBid={bids[bidLot.id]}
          language={language}
          lot={localizeLot(bidLot, language, t)}
          onClose={() => setBidLotId(null)}
          onSubmit={(amount) => placeBid(bidLot.id, amount)}
          t={t}
        />
      )}

      {toast && (
        <div aria-live="polite" className="toast-message">
          <span className="toast-check">✓</span>{toast}
          <button aria-label={t.dismiss} onClick={() => setToast('')} type="button">
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
