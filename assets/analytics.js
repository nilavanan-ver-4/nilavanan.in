/* Interaction metadata only: never send contact addresses or form contents. */
(function () {
  'use strict';
  if (window.nvAnalyticsInstalled) return;
  window.nvAnalyticsInstalled = true;
  document.addEventListener('click', function (event) {
    const el = event.target.closest('a, button');
    if (!el) return;
    const sector = document.documentElement.dataset.theme || 'business';
    let name;
    let service = 'general';
    const href = el.getAttribute('href') || '';
    if (el.matches('button[data-sector]')) {
      name = 'sector_select';
      service = el.dataset.sector;
    } else if (href.startsWith('mailto:')) {
      name = 'email_click';
      service = href.includes('@teleportz.com') ? 'import_export_trade' : sector;
    } else if (href.startsWith('tel:')) {
      name = 'phone_click';
    } else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) {
      name = 'whatsapp_click';
    } else if (el.matches('.dv-btn, [id^="contact-cta-"] button')) {
      if (href === '#') return; // Unavailable store links are not service enquiries.
      name = 'service_click';
      service = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 80);
    } else return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: name,
      sector: name === 'sector_select' ? el.dataset.sector : sector,
      service: service,
      placement: el.closest('footer') ? 'footer' : el.closest('#contact') ? 'contact' : 'content'
    });
  });
})();
