// Avisos do TakeOne (fase 5): só recebe o aviso e abre o app no lugar certo. Não guarda nada em cache (o app sempre
// abre a versão publicada mais nova).
// Versão 2 (14/12/2026): o ícone pequeno da barra (badge) é o icone-aviso-96.png, branco sobre transparente. O Android
// usa só a transparência dele; com o ícone colorido e opaco aparecia um quadrado branco. Mudar este arquivo já faz o
// navegador instalar o serviço novo na próxima vez que o app abrir (o register confere o arquivo byte a byte).
// Versão 3 (15/12/2026): com o app na frente, o aviso aparece no sininho de dentro dele e não na barra do sistema. Quem
// decide é o app: ele responde "mostrei". Sem resposta em 3 s, escondido ou atrás de outra janela, avisa como sempre.
const VERSAO = 3;
async function mostrouNoApp(ids) {
  if (!Array.isArray(ids) || !ids.length) return false;
  const abertas = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter((c) => c.visibilityState === "visible" && c.frameType !== "nested" && c.url.startsWith(self.registration.scope));
  if (!abertas.length) return false;
  return new Promise((r) => {
    setTimeout(() => r(false), 3000);
    for (const c of abertas) { const canal = new MessageChannel(); canal.port1.onmessage = (ev) => { if (ev.data === true) r(true); }; c.postMessage({ tipo: "aviso-chegou", ids }, [canal.port2]); }
  });
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { titulo: "TakeOne", corpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(mostrouNoApp(m.avisos).catch(() => false).then((sim) => sim ? undefined : self.registration.showNotification(m.titulo || "TakeOne", {
    body: m.corpo || "", tag: m.tag || "takeone", renotify: true, icon: "brian-fone-192.png", badge: "brian-aviso-96.png",
    data: { url: m.url || "/takeone/", sw: VERSAO }, timestamp: Date.parse(m.quando) || Date.now(),
  })));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || "/takeone/", self.location.origin).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const minha = abertas.find((c) => c.url.startsWith(new URL("./", self.registration.scope).href));
    if (minha) { await minha.focus(); return minha.navigate(alvo).catch(() => {}); }
    return self.clients.openWindow(alvo);
  })());
});
