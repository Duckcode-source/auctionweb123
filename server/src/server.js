import "dotenv/config";

import http from "node:http";

import app from "./app.js";
import { initSocket } from "./socket/index.js";
import { startAuctionWorker } from "./workers/auction.worker.js";

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

initSocket(server);
startAuctionWorker(3000);

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Socket.IO ready at ws://localhost:${PORT}`);
});