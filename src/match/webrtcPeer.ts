import { decodeLanInvite, encodeLanInvite } from "./invite.ts";
import { waitForChannelOpen, type LanDataChannel } from "./dataChannelTransport.ts";

export const LAN_DATA_CHANNEL = "lan";
export const LAN_STUN_SERVER = "stun:stun.l.google.com:19302";
const ICE_GATHER_MS = 2500;

export type PeerConnectionLike = {
  readonly iceGatheringState: string;
  readonly connectionState: string;
  readonly localDescription: { type: string; sdp: string } | null;
  createDataChannel(label: string): LanDataChannel;
  createOffer(): Promise<{ type: string; sdp?: string }>;
  createAnswer(): Promise<{ type: string; sdp?: string }>;
  setLocalDescription(description: { type: string; sdp?: string }): Promise<void>;
  setRemoteDescription(description: { type: string; sdp: string }): Promise<void>;
  addEventListener(type: "icegatheringstatechange" | "connectionstatechange", listener: () => void): void;
  addEventListener(type: "datachannel", listener: (event: { channel: LanDataChannel }) => void): void;
  close(): void;
};

export type PeerFactory = () => PeerConnectionLike;

export function createBrowserPeer(): PeerConnectionLike {
  return new RTCPeerConnection({
    iceServers: [{ urls: LAN_STUN_SERVER }],
  }) as unknown as PeerConnectionLike;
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

function localSdp(peer: PeerConnectionLike, kind: "offer" | "answer"): string {
  const description = peer.localDescription;
  if (!description || description.sdp.trim().length === 0) {
    throw new Error("Browser contest is missing a local session description");
  }
  if (description.type !== kind) {
    throw new Error("Browser contest produced the wrong session description");
  }
  return description.sdp;
}

export class HostPeerHandshake {
  private readonly peer: PeerConnectionLike;
  private channel: LanDataChannel | null = null;
  private roomCode = "";

  constructor(createPeer: PeerFactory = createBrowserPeer) {
    this.peer = createPeer();
  }

  async createOfferInvite(roomCode: string): Promise<string> {
    this.roomCode = roomCode;
    this.channel = this.peer.createDataChannel(LAN_DATA_CHANNEL);
    const offer = await this.peer.createOffer();
    await this.peer.setLocalDescription(offer);
    await waitForIceGathering(this.peer);
    return encodeLanInvite({
      v: 1,
      kind: "offer",
      code: roomCode,
      type: "offer",
      sdp: localSdp(this.peer, "offer"),
    });
  }

  dataChannel(): LanDataChannel {
    if (!this.channel) {
      throw new Error("Host data channel is missing");
    }
    return this.channel;
  }

  async acceptAnswer(raw: string): Promise<LanDataChannel> {
    const invite = decodeLanInvite(raw);
    if (invite.kind !== "answer") {
      throw new Error("Host needs the guest answer invite");
    }
    if (invite.code !== this.roomCode) {
      throw new Error("Answer invite does not match this room");
    }
    const channel = this.dataChannel();
    await this.peer.setRemoteDescription({ type: "answer", sdp: invite.sdp });
    return waitForChannelOpen(channel);
  }

  close(): void {
    this.channel?.close();
    this.channel = null;
    this.peer.close();
  }
}

export class GuestPeerHandshake {
  private readonly peer: PeerConnectionLike;
  private channel: LanDataChannel | null = null;
  private readonly channelWait: Promise<LanDataChannel>;
  private rejectChannel: ((error: Error) => void) | null;
  readonly code: string;
  readonly answer: string;

  private constructor(
    peer: PeerConnectionLike,
    code: string,
    answer: string,
    channelWait: Promise<LanDataChannel>,
    rejectChannel: (error: Error) => void,
  ) {
    this.peer = peer;
    this.code = code;
    this.answer = answer;
    this.channelWait = channelWait;
    this.rejectChannel = rejectChannel;
    void channelWait.then(
      (channel) => {
        this.channel = channel;
        this.rejectChannel = null;
      },
      () => {
        this.rejectChannel = null;
      },
    );
  }

  static async fromOffer(
    raw: string,
    createPeer: PeerFactory = createBrowserPeer,
  ): Promise<GuestPeerHandshake> {
    const invite = decodeLanInvite(raw);
    if (invite.kind !== "offer") {
      throw new Error("Guest needs the host offer invite");
    }
    const peer = createPeer();
    let rejectChannel: ((error: Error) => void) | null = null;
    const channelWait = new Promise<LanDataChannel>((resolve, reject) => {
      rejectChannel = reject;
      peer.addEventListener("datachannel", (event) => {
        waitForChannelOpen(event.channel).then(resolve, reject);
      });
      peer.addEventListener("connectionstatechange", () => {
        if (peer.connectionState === "failed") {
          reject(new Error("Browser contest could not connect"));
        }
      });
    });
    await peer.setRemoteDescription({ type: "offer", sdp: invite.sdp });
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    await waitForIceGathering(peer);
    if (!rejectChannel) {
      throw new Error("Guest data channel wait is missing");
    }
    return new GuestPeerHandshake(
      peer,
      invite.code,
      encodeLanInvite({
        v: 1,
        kind: "answer",
        code: invite.code,
        type: "answer",
        sdp: localSdp(peer, "answer"),
      }),
      channelWait,
      rejectChannel,
    );
  }

  waitForChannel(): Promise<LanDataChannel> {
    if (this.channel && this.channel.readyState === "open") {
      return Promise.resolve(this.channel);
    }
    return this.channelWait;
  }

  close(): void {
    this.rejectChannel?.(new Error("LAN data channel closed"));
    this.rejectChannel = null;
    this.channel?.close();
    this.channel = null;
    this.peer.close();
  }
}
