/**
 * Hiển thị menu các phần hồ sơ và quản trị; nhận dữ liệu và callback từ module sở hữu.
 */
import { Badge } from "../../../components/ui/index.js";

export default function DashboardSidebar({ user, tabs, tab, setParams, pending, onSignOut }) {
  return (
    <aside className="found-dashboard-nav">
      <div className="found-account-chip">
        <div>{user.fullName.slice(0, 1).toUpperCase()}</div>
        <strong>{user.fullName}</strong>
        <small>{user.email}</small>
        <Badge status={user.verified ? "APPROVED" : "PENDING"}>
          {user.role === "ADMIN" ? "Quản trị viên" : user.verified ? "Đã xác minh" : "Chờ xác minh"}
        </Badge>
      </div>
      <nav aria-label="Quản lý tài khoản">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "is-active" : ""}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setParams({ tab: id })}
          >
            {label}
            {id === "orders" && pending.length > 0 && <span>{pending.length}</span>}
          </button>
        ))}
      </nav>
      <button className="found-signout" onClick={onSignOut}>
        Đăng xuất
      </button>
    </aside>
  );
}
