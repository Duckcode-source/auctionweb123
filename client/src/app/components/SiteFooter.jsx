/**
 * Hiển thị chân trang chung; nhận dữ liệu và callback từ module sở hữu.
 */
import { Link } from "react-router-dom";

export default function SiteFooter({ t }) {
  return (
    <footer className="site-footer">
      <Link className="wordmark footer-wordmark" to="/">
        found<span className="wordmark-period">.</span>
      </Link>
      <span>{t.footerTagline}</span>
      <span>{t.footerCopyright}</span>
    </footer>
  );
}
