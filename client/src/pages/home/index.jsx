/**
 * Ghép hook và component riêng để dựng trang khám phá.
 */
import useHome from "./hooks/useHome.js";
import { Link } from "react-router-dom";
import { money } from "../../shared/lib/format.js";
import Catalog from "./components/AuctionCatalog.jsx";
import { Symbol } from "../../components/ui/index.js";

export default function HomePage({ user, savedIds, savedOnly, setSavedOnly, t, userId, save }) {
  const featured = useHome();
  return (
    <>
      <section aria-labelledby="hero-title" className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            {t.eyebrowHero}
          </div>
          <h1 id="hero-title">
            {t.heroLineOne}
            <br />
            {t.heroLineTwo} <em>{t.heroEmphasis}</em>
          </h1>
          <p className="hero-description">{t.heroDescription}</p>
          <a className="hero-cta" href="#auctions">
            {t.heroCta}
          </a>
          <div className="hero-proof">
            <div aria-hidden="true" className="avatar-stack">
              <span>f</span>
              <span>o</span>
              <span>u</span>
              <span>+</span>
            </div>
            <span>
              <strong>Mỗi món đồ</strong> · một câu chuyện tiếp nối.
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-image-frame">
            <img
              alt={featured?.name || t.heroImageAlt}
              className="hero-image"
              src={
                featured?.image ||
                "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=90"
              }
            />
          </div>
          <div className="hero-note">
            <span className="note-star">✳</span>
            <span>
              {t.heroNote}
              <br />
              <strong>{t.heroNoteStrong}</strong>
            </span>
          </div>
          {featured && (
            <Link className="hero-lot-tag" to={`/product/${featured.id}`}>
              <span className="hero-lot-dot" />
              <span>
                <strong>ĐANG ĐẤU GIÁ</strong>
                <small>{featured.name}</small>
              </span>
              <span className="hero-lot-price">{money(featured.current_price)}</span>
            </Link>
          )}
        </div>
        <div aria-hidden="true" className="hero-side-label">
          {t.heroSideLabel}
        </div>
      </section>
      <section aria-label="Cách hoạt động" className="trust-strip" id="how-it-works">
        <div>
          <Symbol name="shield" size={19} />
          <span>
            <strong>Người tham gia được xác minh</strong>
          </span>
        </div>
        <span aria-hidden="true" className="trust-divider" />
        <div>
          <Symbol name="wallet" size={19} />
          <span>
            <strong>Đặt cọc rõ ràng</strong> · hoàn cọc khi thua
          </span>
        </div>
        <span aria-hidden="true" className="trust-divider" />
        <div>
          <Symbol name="clock" size={19} />
          <span>
            <strong>Giá cập nhật trực tiếp</strong> từ máy chủ
          </span>
        </div>
      </section>
      <Catalog
        key={(userId || "guest") + String(savedOnly)}
        user={user}
        savedIds={savedIds}
        onSave={save}
        savedOnly={savedOnly}
        setSavedOnly={setSavedOnly}
        t={t}
      />
      <section className="closing-banner" id="community">
        <div className="closing-mark">✳</div>
        <div>
          <div className="eyebrow">{t.goodThingsComeAround}</div>
          <h2>{t.closingTitle}</h2>
        </div>
        <a className="closing-cta" href="#auctions">
          {t.exploreAuctions}
        </a>
      </section>
    </>
  );
}
