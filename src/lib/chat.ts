// Fetchply chat widget: loaded on public pages only, never on the admin page.
const CHATBOT_ID = '60d097b6-4262-4fef-b5a1-ece852b252d1';
const SCRIPT_ID = 'fetchply-widget';

export function syncChatWidget(path: string) {
  const loaded = !!document.getElementById(SCRIPT_ID);
  if (path === '/admin') {
    // opened from a public page in the same tab: reload so the widget is gone
    if (loaded) window.location.reload();
    return;
  }
  if (loaded) return;
  const s = document.createElement('script');
  s.id = SCRIPT_ID;
  s.src = 'https://fetchply.com/widget.js?v=0.1.0';
  s.defer = true;
  s.setAttribute('data-chatbot-id', CHATBOT_ID);
  document.body.appendChild(s);
}
