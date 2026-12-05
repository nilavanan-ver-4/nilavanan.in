/* Presentation controls layer over the existing sector and Studio behavior. */
(function () {
  'use strict';
  const sectors = {
    education: { eyebrow: 'Education & exploration', role: 'A technical foundation. A business perspective.', description: 'Computer science graduate and MBA student at Annamalai University, exploring the intersection of software, cloud systems, and business.', primary: ['Explore my journey', '#education-academics'], secondary: ['View certificates', '#education-certifications'], specialties: ['Computer science', 'Financial management', 'Applied learning'], caption: 'Always learning. Always building.' },
    tech: { eyebrow: 'Technology & engineering', role: 'Building software, cloud systems, and practical AI tools.', description: 'My work spans backend development, cloud automation, and AI integrations. Explore the experience, tools, and thinking behind what I build.', primary: ['Explore my experience', '#tech-experience'], secondary: ['View résumés', '#tech-resumes'], specialties: ['Backend development', 'Cloud & DevOps', 'AI integrations'], caption: 'From an idea to a working system.' },
    business: { eyebrow: 'Business & strategy', role: 'Connecting global trade with digital opportunity.', description: 'Director and shareholder at Teleportz and nfashz, with a focus on product sourcing, supply chains, and e-commerce strategy.', primary: ['Explore the ecosystem', '#ecosystem'], secondary: ['Start a conversation', '#contact'], specialties: ['Global trade', 'Product sourcing', 'E-commerce strategy'], caption: 'A connected perspective on business.' },
    studio: { eyebrow: 'Creative work & experiments', role: 'Creative thinking. Thoughtful execution.', description: 'A space for video, image, audio, and motion work, exploring both hands-on craft and AI-assisted creative processes.', primary: ['Explore the studio', '#studio'], secondary: ['Get in touch', '#contact'], specialties: ['Visual storytelling', 'Video & motion', 'AI-assisted creation'], caption: 'Ideas, explored through a creative lens.' }
  };
  const header = document.querySelector('.site-header');
  const menu = document.getElementById('menu-toggle');
  function setMenuOpen(open) {
    header.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    menu.querySelector('svg path').setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 6h16M4 12h16M4 18h16');
  }
  function closeMenu() { setMenuOpen(false); }
  closeMenu();
  menu.addEventListener('click', () => setMenuOpen(!header.classList.contains('menu-open')));
  header.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('menu-open')) { closeMenu(); menu.focus(); } });
  const originalSwitch = window.switchToggle;
  function update(sector) {
    const data = sectors[sector] || sectors.education;
    const portrait = document.getElementById('profile-image');
    const profileImages = {
      business: 'business.png',
      tech: 'tech.png',
      education: 'assets/profiles/education-v1.png',
      studio: 'assets/profiles/studio-v1.png'
    };
    portrait.src = profileImages[sector] || profileImages.education;
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      favicon.type = 'image/png';
      favicon.href = portrait.getAttribute('src');
    }
    portrait.alt = 'Nilavanan S A — ' + (sectors[sector] ? sector : 'education') + ' profile';
    // The final presentation stylesheet also supplies the illustration palette.
    document.documentElement.setAttribute('data-theme', sectors[sector] ? sector : 'education');
    document.getElementById('hero-eyebrow').textContent = data.eyebrow;
    document.getElementById('hero-role').textContent = data.role;
    document.getElementById('hero-description').textContent = data.description;
    document.getElementById('portrait-caption').textContent = data.caption;
    [['hero-primary', data.primary], ['hero-secondary', data.secondary]].forEach(([id, value]) => { const a = document.getElementById(id); a.querySelector('span').textContent = value[0]; a.href = value[1]; });
    const specialties = document.getElementById('hero-specialties');
    specialties.replaceChildren(...data.specialties.map(text => { const span = document.createElement('span'); span.textContent = text; return span; }));
    document.querySelectorAll('[data-sector]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.sector === sector)));
    if (sector === 'studio') { document.getElementById('nav-link-3').textContent = 'Collections'; }
    const creative = sector === 'studio';
    document.querySelector('#contact-heading-education h2').textContent = creative ? "Let's create something." : 'Ready to connect?';
    document.querySelector('#contact-heading-education p').textContent = creative ? 'Tell me about your next creative project.' : 'For academic conversations, collaboration, and career opportunities.';
    document.querySelector('#contact-form-education h3').textContent = creative ? 'Creative enquiry' : 'Academic connect';
    const contextField = document.querySelectorAll('#contact-form-education input')[1];
    document.querySelector('label[for="' + contextField.id + '"]').textContent = creative ? 'Project / context' : 'Institution / context';
    contextField.placeholder = creative ? 'Video, design, audio, or motion project' : 'College, mentor, recruiter, or collaborator';
    const topics = creative ? ['Discuss a project', 'Plan a collaboration', 'Explore an idea'] : ['Discuss academics', 'Review certificates', 'Explore opportunities'];
    document.querySelectorAll('#contact-cta-education button').forEach((button, i) => { button.lastElementChild.textContent = topics[i]; });
    closeMenu();
  }
  window.switchToggle = function (sector) { originalSwitch(sector); update(sector); };
  update(document.documentElement.dataset.theme);

  document.querySelectorAll('[id^="contact-cta-"] button').forEach(button => {
    button.type = 'button';
    button.addEventListener('click', () => {
      const sector = document.documentElement.dataset.theme;
      const form = document.querySelector('#contact-form-' + (sector === 'studio' ? 'education' : sector) + ' form');
      const message = form.querySelector('textarea');
      if (!message.value.trim()) message.value = button.textContent.trim().replace(/\s+/g, ' ').replace(/^\S+\s/, '') + ': ';
      form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
      message.focus({ preventScroll: true });
    });
  });

  // Prepare an email in the visitor's own mail app; no delivery is implied.
  document.querySelectorAll('#contact form').forEach(form => {
    const button = form.querySelector('button');
    button.type = 'submit'; button.textContent = 'Prepare email';
    const note = document.createElement('p'); note.className = 'email-note';
    note.textContent = 'Opens your email app with a draft. Review it there before sending.'; form.appendChild(note);
    const status = document.createElement('p'); status.className = 'email-note'; status.setAttribute('role', 'status'); form.appendChild(status);
    const fields = [...form.querySelectorAll('input, textarea')];
    fields.forEach(field => { field.required = true; field.autocomplete = field === fields[0] ? 'name' : 'off'; });
    form.addEventListener('submit', event => {
      event.preventDefault(); if (!form.reportValidity()) return;
      const sector = document.documentElement.dataset.theme;
      const panel = document.getElementById('contact-' + (sector === 'studio' ? 'education' : sector) + '-panel');
      const mail = panel.querySelector('a[href^="mailto:"]').getAttribute('href').slice(7);
      const body = fields.map(field => { const label = form.querySelector('label[for="' + field.id + '"]'); return (label ? label.textContent.trim().replace(/\s+/g, ' ') : field.name) + ': ' + field.value.trim(); }).join('\n\n');
      window.location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent('Portfolio enquiry · ' + sector) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Email draft requested. If no app opened, use the direct email link alongside this form.';
    });
  });
  // Preserve Studio management in an explicit tools disclosure.
  const toolbar = document.querySelector('#studio .st-toolbar');
  if (toolbar) {
    const details = document.createElement('details'); details.className = 'studio-tools';
    const summary = document.createElement('summary'); summary.textContent = 'Studio workspace tools';
    details.appendChild(summary); toolbar.before(details); details.appendChild(toolbar);
  }
})();
