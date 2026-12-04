/**
 * Ghép hook và component riêng để dựng trang chi tiết sản phẩm và đấu giá.
 */
import AuctionOutcome from "./components/AuctionOutcome.jsx";
import { Link } from "react-router-dom";
import { ErrorState, Loading } from "../../components/ui/index.js";
import ProductGallery from "./components/ProductGallery.jsx";
import AuctionPanel from "./components/AuctionPanel.jsx";
import BidHistory from "./components/BidHistory.jsx";
import RelatedAuctions from "./components/RelatedAuctions.jsx";
import DepositDialog from "./components/DepositDialog.jsx";
import BidDialog from "./components/BidDialog.jsx";
import { useProductDetail } from "./hooks/useProductDetail.js";

export default function ProductDetail({ id, user, saved, onSave }) {
  const {
    changeBidAmount,
    acceptRules,
    setAcceptRules,
    a,
    error,
    connection,
    now,
    refresh,
    setImage,
    tab,
    setTab,
    dialog,
    setDialog,
    busy,
    amount,
    retryPending,
    inlineError,
    wallet,
    history,
    historyPage,
    setHistoryPage,
    phase,
    isOpen,
    gallery,
    selectedImage,
    minimum,
    step,
    liveLabel,
    openBid,
    join,
    submitBid,
    disabled,
    bidText,
  } = useProductDetail({ id, user });
  if (!a)
    return error ? (
      <div className="found-page">
        <ErrorState message={error} onRetry={refresh} />
        <Link className="found-button secondary" to="/">
          Về trang khám phá
        </Link>
      </div>
    ) : (
      <Loading label="Đang mở phòng đấu giá…" />
    );
  return (
    <div className="product-page found-product-page">
      <nav className="product-breadcrumb" aria-label="Đường dẫn">
        <Link to="/">Khám phá</Link>
        <span>/</span>
        <span>{a.category}</span>
        <span>/</span>
        <span>{a.name}</span>
      </nav>
      {error && <ErrorState message={error} onRetry={refresh} />}
      <div className="product-layout">
        <ProductGallery
          a={a}
          setImage={setImage}
          tab={tab}
          setTab={setTab}
          phase={phase}
          gallery={gallery}
          selectedImage={selectedImage}
        />
        <AuctionPanel
          id={id}
          user={user}
          saved={saved}
          onSave={onSave}
          a={a}
          connection={connection}
          now={now}
          busy={busy}

          phase={phase}
          isOpen={isOpen}
          minimum={minimum}
          step={step}
          liveLabel={liveLabel}
          openBid={openBid}
          disabled={disabled}
          bidText={bidText}
        />
      </div>
      <AuctionOutcome result={a.result} />
      <BidHistory
        a={a}

        history={history}
        historyPage={historyPage}
        setHistoryPage={setHistoryPage}
        phase={phase}
      />
      {a.related?.length > 0 && <RelatedAuctions a={a} />}
      {dialog === "deposit" && (
        <DepositDialog
          acceptRules={acceptRules}
          setAcceptRules={setAcceptRules}
          user={user}
          a={a}
          setDialog={setDialog}
          busy={busy}
          inlineError={inlineError}
          wallet={wallet}
          join={join}
        />
      )}
      {dialog === "bid" && (
        <BidDialog
          changeBidAmount={changeBidAmount}
          a={a}
          setDialog={setDialog}
          busy={busy}
          amount={amount}

          retryPending={retryPending}

          inlineError={inlineError}

          isOpen={isOpen}
          minimum={minimum}
          step={step}
          submitBid={submitBid}
        />
      )}
    </div>
  );
}
