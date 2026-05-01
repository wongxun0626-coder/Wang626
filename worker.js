export default {
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    const UUID = "8f3c1c4e-9b72-4c2e-bc9a-1f6d8e2a77aa";
    const PASSWORD = "cfnew123";
    const PROXY = "https://www.cloudflare.com";

    if (pathname === `/${PASSWORD}`) {
      return new Response(
        `vless://${UUID}@${url.hostname}:443?encryption=none&security=tls&type=ws&host=${url.hostname}&path=%2F${UUID}#CFNEW`,
        { status: 200 }
      );
    }

    if (pathname.startsWith(`/${UUID}`)) {
      return vlessOverWS(request, PROXY);
    }

    return fetch(PROXY + pathname, request);
  }
};

async function vlessOverWS(request, proxy) {
  const upgrade = request.headers.get("Upgrade");
  if (upgrade !== "websocket") {
    return new Response("Not a websocket request", { status: 400 });
  }

  const pair = new WebSocketPair();
  const client = pair[0];
  const server = pair[1];

  server.accept();

  const remote = await fetch(proxy, { headers: { Upgrade: "websocket" } });
  const remoteWS = remote.webSocket;
  remoteWS.accept();

  server.addEventListener("message", (e) => remoteWS.send(e.data));
  remoteWS.addEventListener("message", (e) => server.send(e.data));

  return new Response(null, { status: 101, webSocket: client });
}
