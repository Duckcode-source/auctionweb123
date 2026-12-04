/**
 * Quản lý người đăng nhập, danh sách đã lưu, ngôn ngữ và điều hướng của toàn ứng dụng.
 */
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { translations } from "../../shared/i18n/index.js";
import { api } from "../../shared/api/client.js";
import { getSession, saveSession } from "../../shared/auth/session.js";
import { useNotify } from "../../features/notifications/notification-context.js";

export function useApplication() {
  const navigate = useNavigate(),
    location = useLocation(),
    notify = useNotify();
  const [user, setUser] = useState(getSession()?.user || null),
    [ready, setReady] = useState(!getSession()),
    [savedIds, setSavedIds] = useState([]),
    [savedOnly, setSavedOnly] = useState(false),
    [menu, setMenu] = useState(false),
    [language, setLanguage] = useState(() => localStorage.getItem("found-language") || "vi");
  const t = translations[language] || translations.vi,
    userId = user?.id;
  const authMode = ["/login", "/signup"].includes(location.pathname)
    ? location.pathname.slice(1)
    : null;
  const path = authMode ? location.state?.from?.split("?")[0] || "/" : location.pathname;
  const product = path.match(/^\/product\/([a-f0-9-]{36})\/?$/i),
    isProfile = path === "/profile",
    isCreate = path === "/create-auction";
  const syncUser = useCallback(async () => {
    const session = getSession();
    if (!session?.token) return;
    const current = await api("auth/me");
    if (getSession()?.token !== session.token) return;
    setUser(current);
    saveSession({ ...session, user: current });
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (getSession())
        syncUser()
          .catch(() => {})
          .finally(() => active && setReady(true));
    });
    const timer = setInterval(() => syncUser().catch(() => {}), 15000);
    const expired = () => {
      if (getSession()) {
        saveSession(null);
        setUser(null);
        setSavedIds([]);
        notify({
          type: "info",
          title: "Phiên đăng nhập đã hết hạn",
          message: "Vui lòng đăng nhập lại để tiếp tục.",
        });
      }
    };
    const changed = () => syncUser().catch(() => {});
    window.addEventListener("auction:session-expired", expired);
    window.addEventListener("auction:notifications-changed", changed);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("auction:session-expired", expired);
      window.removeEventListener("auction:notifications-changed", changed);
    };
  }, [syncUser, notify]);
  useEffect(() => {
    let active = true;
    if (userId)
      api("watchlist")
        .then((items) => active && setSavedIds(items.map((a) => a.id)))
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("found-language", language);
  }, [language]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (location.hash)
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      else window.scrollTo({ top: 0 });
    }, 50);
    return () => clearTimeout(timer);
  }, [location.pathname, location.hash]);
  useEffect(() => {
    if (ready && !user && (isProfile || isCreate) && !authMode)
      navigate("/login", {
        replace: true,
        state: { from: location.pathname + location.search },
      });
  }, [ready, user, isProfile, isCreate, authMode, navigate, location.pathname, location.search]);
  const productId = product?.[1];
  useEffect(() => {
    if (!productId)
      document.title = isProfile
        ? "Tài khoản của bạn · Found"
        : isCreate
          ? "Đăng phiên đấu giá · Found"
          : t.homeTitle;
  }, [productId, isProfile, isCreate, t.homeTitle]);
  const save = useCallback(
    async (id) => {
      if (!userId) {
        navigate("/login", {
          state: { from: location.pathname + location.search },
        });
        return;
      }
      const saved = !savedIds.includes(id);
      try {
        await api("watchlist", { auctionId: id, saved });
        setSavedIds((current) =>
          saved ? [...new Set([...current, id])] : current.filter((v) => v !== id),
        );
        window.dispatchEvent(new Event("auction:watchlist-changed"));
        notify({
          type: "success",
          message: saved ? "Đã lưu sản phẩm vào bộ sưu tập của bạn." : "Đã bỏ lưu sản phẩm.",
        });
      } catch (e) {
        notify({ type: "error", message: e.message });
      }
    },
    [userId, savedIds, navigate, location.pathname, location.search, notify],
  );
  function authenticated(account) {
    setSavedIds([]);
    setUser(account);
    setReady(true);
    navigate(location.state?.from || "/", { replace: true });
  }
  async function logout() {
    try {
      await api("auth/logout", {});
      notify({ type: "success", message: "Bạn đã đăng xuất." });
    } catch (e) {
      notify({
        type: "info",
        message: "Đã đăng xuất trên thiết bị này. " + e.message,
      });
    } finally {
      saveSession(null);
      setUser(null);
      setSavedIds([]);
      navigate("/");
    }
  }
  function profileSaved(account) {
    setUser(account);
    saveSession({ ...getSession(), user: account });
  }
  function favorites() {
    if (!user) {
      navigate("/login", { state: { from: "/profile?tab=saved" } });
      return;
    }
    setSavedOnly(!savedOnly);
    navigate("/#auctions");
  }

  return {
    navigate,
    location,
    user,
    ready,
    savedIds,
    savedOnly,
    setSavedOnly,
    menu,
    setMenu,
    language,
    setLanguage,
    t,
    userId,
    authMode,
    path,
    product,
    isProfile,
    isCreate,
    save,
    authenticated,
    logout,
    profileSaved,
    favorites,
  };
}
