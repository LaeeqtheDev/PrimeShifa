import { useTr } from '../i18n';
import { brand } from '../data';
import { buildWhatsAppUrl } from './Booking';
import { Icon } from './ui';

export default function WhatsAppButton() {
  const tr = useTr();
  return (
    <a
      className="whatsapp-float"
      href={buildWhatsAppUrl(`Hello ${brand}, I would like some information.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
    >
      <span className="whatsapp-label">{tr('Chat with us')}</span>
      <span className="whatsapp-icon">
        <Icon name="whatsapp" size={30} filled />
      </span>
    </a>
  );
}
