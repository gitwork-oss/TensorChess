import { waitForChannelOpen, type LanDataChannel } from "./dataChannelTransport.ts";
import { peerChatLog, peerChatWarn } from "./peerChatDebug.ts";
import { PEER_CHAT_CHANNEL } from "./peerChatProtocol.ts";
import { encodePeerSignal, parsePeerSignal } from "./peerSignalCodec.ts";
import type { PeerSignalingBridge } from "./peerSignaling.ts";
import {
  LAN_STUN_SERVER,
  createBrowserPeer,
  type PeerConnectionLike,
  type PeerFactory,
} from "./webrtcPeer.ts";

const ICE_GATHER_MS = 2500;

type NegotiationOptions = {
  role: "host" | "guest";
  signaling: PeerSignalingBridge;
  createPeer?: PeerFactory;
  onChannel: (channel: LanDataChannel) => void;
  onFailed: () => void;
};

function bindIceCandidates(
  peer: PeerConnectionLike,
  signaling: PeerSignalingBridge,
  role: NegotiationOptions["role"],
): void {
  const native = peer as RTCPeerConnection;
  if (typeof native.addEventListener !== "function") {
    return;
  }
  native.addEventListener("icecandidate", (event) => {
    const candidate = event.candidate;
    if (!candidate) {
      return;
    }
    signaling.send(
      encodePeerSignal({
        v: 1,
        kind: "ice",
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      }),
    );
    peerChatLog(role, "ice-sent", { mid: candidate.sdpMid });
  });
}

async function addRemoteIce(
  peer: PeerConnectionLike,
  payload: string,
  role: NegotiationOptions["role"],
): Promise<void> {
  const envelope = parsePeerSignal(payload);
  if (envelope.kind !== "ice") {
    return;
  }
  const native = peer as RTCPeerConnection;
  if (typeof native.addIceCandidate !== "function") {
    return;
  }
  try {
    await native.addIceCandidate({
      candidate: envelope.candidate,
      sdpMid: envelope.sdpMid,
      sdpMLineIndex: envelope.sdpMLineIndex,
    });
  } catch (error) {
    peerChatWarn(role, "ice-add-failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
  }
}

async function waitForIceGathering(peer: PeerConnectionLike): Promise<void> {
  if (peer.iceGatheringState === "complete") {
    return;
  }
  await new Promise<void>((resolve) => {
    const finish = (): void => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, ICE_GATHER_MS);
    peer.addEventListener("icegatheringstatechange", () => {
      if (peer.iceGatheringState === "complete") {
        finish();
      }
    });
  });
}

export function startLanPeerChatNegotiation(options: NegotiationOptions): () => void {
  const createPeer = options.createPeer ?? createBrowserPeer;
  const peer = createPeer();
  const role = options.role;
  let chatChannel: LanDataChannel | null = null;
  let closed = false;
  let remoteDescriptionSet = false;
  let inboundBound = false;
  const pendingIce: string[] = [];
  let helloTimer: ReturnType<typeof setInterval> | null = null;

  const fail = (reason: string): void => {
    if (closed) {
      return;
    }
    peerChatWarn(role, "negotiation-failed", { reason });
    closed = true;
    if (helloTimer !== null) {
      clearInterval(helloTimer);
      helloTimer = null;
    }
    options.signaling.onSignal(null);
    chatChannel?.close();
    chatChannel = null;
    peer.close();
    options.onFailed();
  };

  const openChat = (channel: LanDataChannel): void => {
    if (closed || inboundBound) {
      return;
    }
    inboundBound = true;
    peerChatLog(role, "channel-bind", {
      label: channel.label ?? "",
      state: channel.readyState,
    });
    waitForChannelOpen(channel)
      .then((open) => {
        if (closed) {
          return;
        }
        chatChannel = open;
        peerChatLog(role, "channel-open", { state: open.readyState });
        options.onChannel(open);
      })
      .catch(() => {
        fail("chat-channel-open");
      });
  };

  if (options.role === "guest") {
    peer.addEventListener("datachannel", (event) => {
      const label = event.channel.label ?? "";
      peerChatLog("guest", "datachannel", { label });
      if (label === PEER_CHAT_CHANNEL) {
        openChat(event.channel);
      }
    });
  }

  if (options.role === "host") {
    const hostChannel = peer.createDataChannel(PEER_CHAT_CHANNEL);
    openChat(hostChannel);
    peerChatLog("host", "channel-created");
  }

  peer.addEventListener("connectionstatechange", () => {
    peerChatLog(role, "connection-state", { state: peer.connectionState });
    if (peer.connectionState === "failed" || peer.connectionState === "closed") {
      fail("peer-connection-state");
    }
  });

  bindIceCandidates(peer, options.signaling, role);

  const sendHostOffer = async (): Promise<void> => {
    const existing = peer.localDescription;
    if (existing?.type === "offer" && existing.sdp) {
      peerChatLog("host", "offer-resent", { chars: existing.sdp.length });
      options.signaling.send(
        encodePeerSignal({ v: 1, kind: "sdp", type: "offer", sdp: existing.sdp }),
      );
      return;
    }
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIceGathering(peer);
    const local = peer.localDescription;
    if (!local?.sdp) {
      throw new Error("chat offer is missing");
    }
    peerChatLog("host", "offer-sent", { chars: local.sdp.length });
    options.signaling.send(encodePeerSignal({ v: 1, kind: "sdp", type: "offer", sdp: local.sdp }));
  };

  const handleSignal = async (payload: string): Promise<void> => {
    if (closed) {
      return;
    }
    try {
      const envelope = parsePeerSignal(payload);
      if (envelope.kind === "hello") {
        peerChatLog("host", "hello-received");
        if (options.role === "host" && !remoteDescriptionSet) {
          await sendHostOffer();
        }
        return;
      }
      if (envelope.kind === "ice") {
        if (!remoteDescriptionSet) {
          pendingIce.push(payload);
          return;
        }
        await addRemoteIce(peer, payload, role);
        return;
      }
      if (envelope.kind === "sdp" && options.role === "guest" && envelope.type === "offer") {
        await peer.setRemoteDescription({ type: "offer", sdp: envelope.sdp });
        remoteDescriptionSet = true;
        if (helloTimer !== null) {
          clearInterval(helloTimer);
          helloTimer = null;
        }
        peerChatLog("guest", "offer-applied");
        for (const icePayload of pendingIce.splice(0)) {
          await addRemoteIce(peer, icePayload, role);
        }
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await waitForIceGathering(peer);
        const local = peer.localDescription;
        if (!local?.sdp) {
          throw new Error("chat answer is missing");
        }
        peerChatLog("guest", "answer-sent", { chars: local.sdp.length });
        options.signaling.send(encodePeerSignal({ v: 1, kind: "sdp", type: "answer", sdp: local.sdp }));
        return;
      }
      if (envelope.kind === "sdp" && options.role === "host" && envelope.type === "answer") {
        await peer.setRemoteDescription({ type: "answer", sdp: envelope.sdp });
        remoteDescriptionSet = true;
        peerChatLog("host", "answer-applied");
        for (const icePayload of pendingIce.splice(0)) {
          await addRemoteIce(peer, icePayload, role);
        }
      }
    } catch (error) {
      fail(error instanceof Error ? error.message : "signal-handler");
    }
  };

  let signalChain: Promise<void> = Promise.resolve();
  options.signaling.onSignal((payload) => {
    signalChain = signalChain
      .then(() => handleSignal(payload))
      .catch((error: unknown) => {
        fail(error instanceof Error ? error.message : "signal-chain");
      });
  });

  peerChatLog(role, "negotiation-start");

  if (options.role === "guest") {
    const pingHello = (): void => {
      if (closed || remoteDescriptionSet) {
        return;
      }
      peerChatLog("guest", "hello-sent");
      options.signaling.send(encodePeerSignal({ v: 1, kind: "hello" }));
    };
    pingHello();
    helloTimer = setInterval(pingHello, 1500);
  }

  return () => {
    if (closed) {
      return;
    }
    closed = true;
    if (helloTimer !== null) {
      clearInterval(helloTimer);
      helloTimer = null;
    }
    options.signaling.onSignal(null);
    chatChannel?.close();
    chatChannel = null;
    peer.close();
  };
}

export function lanChatIceServers(): { urls: string }[] {
  return [{ urls: LAN_STUN_SERVER }];
}