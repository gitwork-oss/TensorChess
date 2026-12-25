import { waitForChannelOpen, type LanDataChannel } from "./dataChannelTransport.ts";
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

function bindIceCandidates(peer: PeerConnectionLike, signaling: PeerSignalingBridge): void {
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
  });
}

async function addRemoteIce(peer: PeerConnectionLike, payload: string): Promise<void> {
  const envelope = parsePeerSignal(payload);
  if (envelope.kind !== "ice") {
    return;
  }
  const native = peer as RTCPeerConnection;
  if (typeof native.addIceCandidate !== "function") {
    return;
  }
  await native.addIceCandidate({
    candidate: envelope.candidate,
    sdpMid: envelope.sdpMid,
    sdpMLineIndex: envelope.sdpMLineIndex,
  });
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
  let chatChannel: LanDataChannel | null = null;
  let closed = false;
  let remoteDescriptionSet = false;
  const pendingIce: string[] = [];
  let helloTimer: ReturnType<typeof setInterval> | null = null;

  const fail = (): void => {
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
    options.onFailed();
  };

  const openChat = (channel: LanDataChannel): void => {
    if (closed) {
      return;
    }
    waitForChannelOpen(channel)
      .then((open) => {
        if (closed) {
          return;
        }
        chatChannel = open;
        options.onChannel(open);
      })
      .catch(() => {
        fail();
      });
  };

  if (options.role === "guest") {
    peer.addEventListener("datachannel", (event) => {
      if (event.channel.label === PEER_CHAT_CHANNEL) {
        openChat(event.channel);
      }
    });
  }

  peer.addEventListener("connectionstatechange", () => {
    if (peer.connectionState === "failed" || peer.connectionState === "closed") {
      fail();
    }
  });

  bindIceCandidates(peer, options.signaling);

  const sendHostOffer = async (): Promise<void> => {
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIceGathering(peer);
    const local = peer.localDescription;
    if (!local?.sdp) {
      throw new Error("chat offer is missing");
    }
    options.signaling.send(encodePeerSignal({ v: 1, kind: "sdp", type: "offer", sdp: local.sdp }));
  };

  if (options.role === "host") {
    const hostChannel = peer.createDataChannel(PEER_CHAT_CHANNEL);
    openChat(hostChannel);
  }

  const handleSignal = async (payload: string): Promise<void> => {
    if (closed) {
      return;
    }
    try {
      const envelope = parsePeerSignal(payload);
      if (envelope.kind === "hello") {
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
        await addRemoteIce(peer, payload);
        return;
      }
      if (envelope.kind === "sdp" && options.role === "guest" && envelope.type === "offer") {
        await peer.setRemoteDescription({ type: "offer", sdp: envelope.sdp });
        remoteDescriptionSet = true;
        if (helloTimer !== null) {
          clearInterval(helloTimer);
          helloTimer = null;
        }
        for (const icePayload of pendingIce.splice(0)) {
          await addRemoteIce(peer, icePayload);
        }
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        await waitForIceGathering(peer);
        const local = peer.localDescription;
        if (!local?.sdp) {
          throw new Error("chat answer is missing");
        }
        options.signaling.send(encodePeerSignal({ v: 1, kind: "sdp", type: "answer", sdp: local.sdp }));
        return;
      }
      if (envelope.kind === "sdp" && options.role === "host" && envelope.type === "answer") {
        await peer.setRemoteDescription({ type: "answer", sdp: envelope.sdp });
        remoteDescriptionSet = true;
        for (const icePayload of pendingIce.splice(0)) {
          await addRemoteIce(peer, icePayload);
        }
      }
    } catch {
      fail();
    }
  };

  options.signaling.onSignal((payload) => {
    void handleSignal(payload);
  });

  if (options.role === "guest") {
    const pingHello = (): void => {
      if (closed || remoteDescriptionSet) {
        return;
      }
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