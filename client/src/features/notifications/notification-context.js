/**
 * Context và hook để các màn hình gửi toast qua một provider dùng chung.
 */
import { createContext, useContext } from "react";

export const NotificationContext = createContext(null);
export const useNotify = () => useContext(NotificationContext);
