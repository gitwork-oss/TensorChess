export type PlaylistTransport = {
  back: string[];
  forward: string[];
};

export type TransportStep =
  | { kind: "fair" }
  | { kind: "id"; trackId: string };

export function emptyPlaylistTransport(): PlaylistTransport {
  return { back: [], forward: [] };
}

export function canGoBack(transport: PlaylistTransport): boolean {
  return transport.back.length > 0;
}

export function rememberBeforeLeave(
  transport: PlaylistTransport,
  currentId: string,
  clearForward: boolean,
): PlaylistTransport {
  if (!currentId) {
    return transport;
  }
  const back = [...transport.back];
  if (back[back.length - 1] !== currentId) {
    back.push(currentId);
  }
  return {
    back,
    forward: clearForward ? [] : [...transport.forward],
  };
}

export function stepBack(
  transport: PlaylistTransport,
  currentId: string,
): { transport: PlaylistTransport; step: TransportStep | null } {
  if (transport.back.length === 0) {
    return { transport, step: null };
  }
  const back = [...transport.back];
  const trackId = back.pop();
  if (!trackId) {
    return { transport, step: null };
  }
  return {
    transport: {
      back,
      forward: [...transport.forward, currentId],
    },
    step: { kind: "id", trackId },
  };
}

export function stepForward(
  transport: PlaylistTransport,
  currentId: string,
): { transport: PlaylistTransport; step: TransportStep } {
  if (transport.forward.length === 0) {
    return { transport, step: { kind: "fair" } };
  }
  const forward = [...transport.forward];
  const trackId = forward.pop();
  if (!trackId) {
    return { transport, step: { kind: "fair" } };
  }
  const back = [...transport.back];
  if (back[back.length - 1] !== currentId) {
    back.push(currentId);
  }
  return {
    transport: { back, forward },
    step: { kind: "id", trackId },
  };
}