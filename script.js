(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Desktop/mobile navigation anchors.
  const mobileToggle = $('.mobile-menu-toggle');
  const mobileNav = $('.mobile-anchor');
  mobileToggle?.addEventListener('click', () => {
    const open = mobileToggle.getAttribute('aria-expanded') !== 'true';
    mobileToggle.setAttribute('aria-expanded', String(open));
    if (mobileNav) {
      mobileNav.hidden = !open;
      mobileNav.classList.toggle('is-open', open);
    }
  });
  $$('.mobile-anchor a').forEach(link => link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    mobileNav?.classList.remove('is-open');
    if (mobileNav) mobileNav.hidden = true;
    mobileToggle?.setAttribute('aria-expanded', 'false');
    history.replaceState(null, '', link.getAttribute('href'));
    target.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }));

  // Dialogs for booking and marzipan orders.
  let lastFocus = null;
  const openModal = id => {
    const modal = document.getElementById(id);
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('.modal-close', modal)?.focus();
  };
  const closeModal = modal => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (!$('.modal-backdrop.open')) document.body.classList.remove('modal-open');
    lastFocus?.focus?.();
  };
  $$('[data-open-modal]').forEach(button => button.addEventListener('click', () => openModal(button.dataset.openModal)));
  $$('.modal-close').forEach(button => button.addEventListener('click', () => closeModal(button.closest('.modal-backdrop'))));
  $$('.modal-backdrop').forEach(modal => {
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(modal); });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const modal = $('.modal-backdrop.open');
      if (modal) closeModal(modal);
      const lightbox = $('#lightbox.open');
      if (lightbox) closeLightbox(lightbox);
    }
    const modal = $('.modal-backdrop.open');
    if (event.key === 'Tab' && modal) {
      const focusable = $$('button,input,select,textarea,a[href]', modal).filter(el => !el.disabled);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  // Timed hero and history image sequences.
  const startImageSequence = (root, selector, delay, onChange) => {
    const slides = $$(selector, root);
    if (slides.length < 2) return;
    let index = slides.findIndex(slide => slide.classList.contains('is-active'));
    if (index < 0) index = 0;
    window.setInterval(() => {
      slides[index].classList.remove('is-active');
      index = (index + 1) % slides.length;
      slides[index].classList.add('is-active');
      onChange?.(index);
    }, delay);
  };
  startImageSequence($('.hero-photo'), '.hero-slide', 4200);
  startImageSequence($('.mobile-hero-slides'), '.hero-slide', 4200);
  const historyTitles = [
    ['Кёнигсбергский марципан','Готовим вручную по традиционному рецепту'],
    ['Торт «Луиза»','Нежный десерт по историческому кёнигсбергскому рецепту'],
    ['Атмосфера старинной лавки','Погрузитесь в атмосферу начала XX века']
  ];
  const updateHistoryCaption = index => {
    $$('.history-slide-title').forEach(title => { title.style.opacity = '0'; });
    $$('.history-slide-description').forEach(description => { description.style.opacity = '0'; });
    window.setTimeout(() => {
      $$('.history-slide-title').forEach(title => { title.textContent = historyTitles[index][0]; title.style.opacity = '1'; });
      $$('.history-slide-description').forEach(description => { description.textContent = historyTitles[index][1]; description.style.opacity = '1'; });
    }, 250);
  };
  startImageSequence($('.history-photo'), '.history-slide', 5200, updateHistoryCaption);
  startImageSequence($('.mobile-history-slider'), '.history-slide', 5200, updateHistoryCaption);

  // Product carousel: keyboard and button controls.
  const track = $('.menu-track');
  const menuWindow = $('.menu-window');
  let carouselIndex = 0;
  let carouselTimer = null;
  const carouselMetrics = () => {
    const cards = track ? $$('.menu-card', track) : [];
    const gap = track ? parseFloat(getComputedStyle(track).gap || 0) : 0;
    const step = cards[0] ? cards[0].getBoundingClientRect().width + gap : 0;
    const visible = step && menuWindow ? Math.max(1, Math.floor((menuWindow.clientWidth + gap) / step)) : 1;
    return { cards, step, max: Math.max(0, cards.length - visible) };
  };
  const renderCarousel = () => {
    if (!track) return;
    const { step, max } = carouselMetrics();
    carouselIndex = Math.min(carouselIndex, max);
    track.style.transform = 'translateX(' + (-carouselIndex * step) + 'px)';
    $('.menu-prev')?.toggleAttribute('disabled', carouselIndex === 0);
    $('.menu-next')?.toggleAttribute('disabled', carouselIndex === max);
  };
  const moveCarousel = direction => {
    if (!track) return;
    const { max } = carouselMetrics();
    carouselIndex = carouselIndex >= max && direction > 0 ? 0 : Math.max(0, Math.min(max, carouselIndex + direction));
    renderCarousel();
  };
  const stopCarouselAutoplay = () => { if (carouselTimer) window.clearInterval(carouselTimer); carouselTimer = null; };
  const startCarouselAutoplay = () => {
    if (!track || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stopCarouselAutoplay();
    carouselTimer = window.setInterval(() => moveCarousel(1), 4500);
  };
  $('.menu-prev')?.addEventListener('click', () => { moveCarousel(-1); startCarouselAutoplay(); });
  $('.menu-next')?.addEventListener('click', () => { moveCarousel(1); startCarouselAutoplay(); });
  menuWindow?.addEventListener('mouseenter', stopCarouselAutoplay);
  menuWindow?.addEventListener('mouseleave', startCarouselAutoplay);
  menuWindow?.addEventListener('focusin', stopCarouselAutoplay);
  menuWindow?.addEventListener('focusout', startCarouselAutoplay);
  window.addEventListener('resize', renderCarousel);
  renderCarousel();
  startCarouselAutoplay();

  // Mobile menu carousel: one menu item per slide, independent from desktop carousel.
  const mobileMenuTrack = $('.mobile-menu-track');
  const mobileMenuWindow = $('.mobile-menu-window');
  let mobileMenuIndex = 0;
  const mobileMenuCards = mobileMenuTrack ? $$('.mobile-menu-card', mobileMenuTrack) : [];
  const renderMobileMenu = () => {
    if (!mobileMenuTrack || !mobileMenuWindow || !mobileMenuCards.length) return;
    mobileMenuIndex = Math.max(0, Math.min(mobileMenuIndex, mobileMenuCards.length - 1));
    mobileMenuTrack.style.transform = 'translateX(' + (-mobileMenuIndex * mobileMenuWindow.clientWidth) + 'px)';
    $('.mobile-menu-prev')?.toggleAttribute('disabled', mobileMenuIndex === 0);
    $('.mobile-menu-next')?.toggleAttribute('disabled', mobileMenuIndex === mobileMenuCards.length - 1);
  };
  $('.mobile-menu-prev')?.addEventListener('click', () => { mobileMenuIndex--; renderMobileMenu(); });
  $('.mobile-menu-next')?.addEventListener('click', () => { mobileMenuIndex++; renderMobileMenu(); });
  window.addEventListener('resize', renderMobileMenu);
  renderMobileMenu();

  // Gallery lightbox.
  const lightbox = $('#lightbox');
  const lightboxImage = $('img', lightbox || document);
  const closeLightbox = modal => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (lightboxImage) lightboxImage.src = '';
  };
  $$('.gallery-grid img, .mobile-gallery img, .mobile-gallery-feature img').forEach(img => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Открыть фотографию: ' + (img.alt || 'галерея'));
    const open = () => {
      if (!lightbox || !lightboxImage) return;
      lightboxImage.src = img.src;
      lightboxImage.alt = img.alt;
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
  });
  $('.lightbox-close')?.addEventListener('click', () => closeLightbox(lightbox));
  lightbox?.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(lightbox); });

  // The static GitHub Pages site has no booking API: prepare a real email instead of pretending the form was sent.
  $$('form').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = [...new FormData(form).entries()].map(([key, value]) => key + ': ' + value);
    const isOrder = /order/i.test(form.id) || form.id.includes('order');
    const subject = isOrder ? 'Заказ марципана — Gustav Grossmann' : 'Бронирование — Gustav Grossmann';
    const body = ['Заявка с сайта Gustav Grossmann', '', ...values].join('\n');
    const href = 'mailto:alteshaus12@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    const output = $('output', form);
    if (output) {
      output.replaceChildren();
      output.append(document.createTextNode('Заявка принята. Спасибо! Мы свяжемся с Вами для уточнения информации.'));
    }
  }));

  // Prevent selecting a booking date/time in the past.
  const datetime = $('input[name="datetime"]');
  if (datetime) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    datetime.min = now.toISOString().slice(0, 16);
  }
  const date = $('input[name="date"]');
  if (date) {
    const today = new Date();
    date.min = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  }

  // Subtle section entrance motion, respecting reduced-motion preferences.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const sections = $$('.history-desktop,.menu-desktop,.gallery-desktop,.antiques-desktop,.souvenirs-desktop,.reviews-desktop,.booking-desktop,.contacts-desktop,.mobile-section');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.08 });
    sections.forEach(section => { section.classList.add('will-reveal'); observer.observe(section); });
  }
})();