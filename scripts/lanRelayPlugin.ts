import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { Plugin } from "vite";
import { WebSocketServer, type WebSocket } from "ws";
import {
  LAN_INFO_PATH,
  LAN_SOCKET_PATH,
  LanRelay,
  decodeJson,
  encodeMessage,
  parseClientMessage,
  type LanInfo,
} from "../net/src/index.ts";
import { advertisedLanUrls } from "./lanAddresses.ts";

const LAN_PORT = 8787;

export function lanRelayPlugin(): Plugin {
  return {
    name: "tensorchess-lan-relay",
    configureServer(server) {
      const relay = new LanRelay();
      const sockets = new Map<string, WebSocket>();
      const socketIds = new WeakMap<WebSocket, string>();
      let nextId = 1;
      const wss = new WebSocketServer({ noServer: true });

      const send = (clientId: string, payload: string): void => {
        const socket = sockets.get(clientId);
        if (!socket || socket.readyState !== socket.OPEN) {
          return;
        }
        socket.send(payload);
      };

      wss.on("connection", (socket: WebSocket) => {
        const clientId = `lan-${nextId}`;
        nextId += 1;
        socketIds.set(socket, clientId);
        sockets.set(clientId, socket);

        socket.on("message", (raw) => {
          try {
            const text = typeof raw === "string" ? raw : raw.toString();
            const message = parseClientMessage(decodeJson(text));
            const id = socketIds.get(socket);
            if (!id) {
              throw new Error("LAN socket is missing a client id");
            }
            const outbound = relay.handle(id, message);
            for (const entry of outbound) {
              send(entry.clientId, encodeMessage(entry.message));
            }
          } catch (error) {
            const message = error instanceof Error ? error.message : "Invalid LAN message";
            send(clientId, encodeMessage({ type: "error", message }));
          }
        });

        socket.on("close", () => {
          sockets.delete(clientId);
          const outbound = relay.leave(clientId);
          for (const entry of outbound) {
            send(entry.clientId, encodeMessage(entry.message));
          }
        });
      });

      server.httpServer?.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
        const url = request.url ?? "";
        if (url !== LAN_SOCKET_PATH && !url.startsWith(`${LAN_SOCKET_PATH}?`)) {
          return;
        }
        wss.handleUpgrade(request, socket, head, (websocket) => {
          wss.emit("connection", websocket, request);
        });
      });

      server.middlewares.use(LAN_INFO_PATH, (_request, response) => {
        const address = server.httpServer?.address();
        const port =
          address && typeof address === "object" && address.port ? address.port : LAN_PORT;
        void advertisedLanUrls(port)
          .then((urls) => {
            const info: LanInfo = { urls, port };
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify(info));
          })
          .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : "LAN address lookup failed";
            response.statusCode = 500;
            response.end(message);
          });
      });
    },
  };
}
