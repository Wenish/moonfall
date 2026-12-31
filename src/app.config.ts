import { defineServer, defineRoom, monitor, playground } from "colyseus";
import { addDiscord } from "./discord.js";
import { addHealth } from "./health.js";
import { CafeRoom } from "./rooms/CafeRoom.js";
import { HomeRoom } from "./rooms/HomeRoom.js";
import { LessonRoom } from "./rooms/LessonRoom.js";
import { LobbyRoom } from "./rooms/LobbyRoom.js";
import { NightRoom } from "./rooms/NightRoom.js";
import { StoreRoom } from "./rooms/StoreRoom.js";
import { TacticsRoom } from "./rooms/TacticsRoom.js";

/**
 * Goes to the default WebSocket transport, which pings every 3 seconds and drops who misses this many in a row.
 * Its own limit of 2 dropped slow computers while they were still building the table.
 * It also drops who sends more than 4 KB at once, and the list of cards a page knows (for boosters) is longer than that since the 8th century.
 */
const transportOptions = { pingMaxRetries: 10, maxPayload: 16 * 1024 };

const server = defineServer({
  ...transportOptions,
  rooms: {
    lobby: defineRoom(LobbyRoom),
    store: defineRoom(StoreRoom),
    home: defineRoom(HomeRoom),
    cafe: defineRoom(CafeRoom),
    lesson: defineRoom(LessonRoom),
    tactics: defineRoom(TacticsRoom),
    night: defineRoom(NightRoom),
  },

  express: (app) => {
    addHealth(app);
    addDiscord(app);
    if (process.env.NODE_ENV !== "production") {
      app.use("/monitor", monitor());
      app.use("/playground", playground());
    }
  }
});

export default server;

/** Named export read by the `colyseus/vite` plugin's `serverEntry`. */
export { server };
