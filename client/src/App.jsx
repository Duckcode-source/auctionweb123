/**
 * Gắn provider thông báo và khởi chạy ứng dụng Found.
 */
import Application from "./app/Application.jsx";
import { NotificationProvider } from "./features/notifications/NotificationProvider.jsx";
import "./app/styles/App.css";
import "./shared/styles/features.css";

export default function App() {
  return (
    <NotificationProvider>
      <Application />
    </NotificationProvider>
  );
}
