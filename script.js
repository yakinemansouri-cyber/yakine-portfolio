/* Yakine — portfolio interactions: reveal on scroll, active nav, copy email. */

(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal on scroll */
  const targets = document.querySelectorAll(
    '.skill, .project, .section-label, .about-copy, .tags, .contact h2, .email, .copy'
  );
  targets.forEach(el => el.classList.add('reveal'));

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .14 });
  targets.forEach(el => revealObserver.observe(el));

  /* Active section */
  const links = Array.from(document.querySelectorAll('.nav a'));
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.style.color =
        link.getAttribute('href') === '#' + entry.target.id ? 'var(--accent)' : ''
      );
    });
  }, { rootMargin: '-40% 0px -52% 0px' });
  ['work', 'about', 'contact'].forEach(id => sectionObserver.observe(document.getElementById(id)));

  /* Copy email */
  const email = 'yakine.mansouri@polytechnicien.tn';
  const toast = document.getElementById('toast');
  let timer;
  function show(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 2000);
  }

  document.getElementById('copyEmail').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch (error) {
      const helper = document.createElement('textarea');
      helper.value = email;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    show('Email copied');
  });

  if (reduced) targets.forEach(el => el.classList.add('is-visible'));
})();
